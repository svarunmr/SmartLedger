from datetime import date
from concurrent.futures import TimeoutError
from io import BytesIO
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from .models import (
    Portfolio,
    PortfolioSale,
    RecommendationSession,
    SIPPlan,
    Transaction
)
from .services.data_processor import load_and_process_data
from .services.llm_integration import generate_gemini_response
from .services.gemini_client import (
    analyze_receipt_image,
    extract_json_payload,
    generate_gemini_json,
    safe_generate_content,
)
from .services.recommendation_engine import (
    calculate_user_risk_score,
    recommend_funds,
)


class FinancialSnapshotTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username='snapshot-user',
            password='test-pass-123'
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_snapshot_separates_spending_from_wealth_building(self):
        Transaction.objects.bulk_create([
            Transaction(
                user=self.user,
                category='income',
                date=date(2026, 5, 1),
                description='Salary',
                amount=100000
            ),
            Transaction(
                user=self.user,
                category='food',
                date=date(2026, 5, 2),
                description='Groceries',
                amount=30000
            ),
            Transaction(
                user=self.user,
                category='investment',
                date=date(2026, 5, 3),
                description='SIP',
                amount=20000
            ),
            Transaction(
                user=self.user,
                category='savings',
                date=date(2026, 5, 4),
                description='Emergency fund',
                amount=10000
            ),
        ])

        response = self.client.get(
            '/api/financial-snapshot/?month=5&year=2026'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['cash_flow']['income'], 100000)
        self.assertEqual(response.data['cash_flow']['spending'], 30000)
        self.assertEqual(
            response.data['cash_flow']['spending_by_category'],
            [{'category': 'food', 'amount': 30000.0}]
        )
        self.assertEqual(response.data['cash_flow']['investments'], 20000)
        self.assertEqual(response.data['cash_flow']['savings'], 10000)
        self.assertEqual(response.data['cash_flow']['tax'], 0)
        self.assertEqual(response.data['cash_flow']['net_cash_flow'], 40000)
        self.assertEqual(
            response.data['cash_flow']['investable_surplus'],
            70000
        )

    def test_snapshot_investable_surplus_subtracts_active_sips(self):
        SIPPlan.objects.create(
            user=self.user,
            monthly_amount=15000,
            goal='Wealth',
            investment_horizon=10
        )
        Transaction.objects.bulk_create([
            Transaction(
                user=self.user,
                category='income',
                date=date(2026, 5, 1),
                description='Salary',
                amount=100000
            ),
            Transaction(
                user=self.user,
                category='food',
                date=date(2026, 5, 2),
                description='Groceries',
                amount=30000
            ),
            Transaction(
                user=self.user,
                category='investment',
                date=date(2026, 5, 3),
                description='Fund purchase',
                amount=20000
            ),
        ])

        response = self.client.get(
            '/api/financial-snapshot/?month=5&year=2026'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['cash_flow']['investable_surplus'],
            55000
        )
        self.assertEqual(
            response.data['cash_flow']['active_sip_amount'],
            15000
        )

    def test_snapshot_only_counts_active_sips(self):
        for status, amount in [
            (SIPPlan.STATUS_ACTIVE, 10000),
            (SIPPlan.STATUS_PAUSED, 20000),
            (SIPPlan.STATUS_COMPLETED, 30000),
        ]:
            SIPPlan.objects.create(
                user=self.user,
                monthly_amount=amount,
                goal=status,
                investment_horizon=5,
                status=status
            )

        response = self.client.get(
            '/api/financial-snapshot/?month=5&year=2026'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['cash_flow']['active_sip_amount'],
            10000
        )

    def test_category_metadata_endpoint_returns_groups(self):
        response = self.client.get('/api/meta/transaction-categories/')

        self.assertEqual(response.status_code, 200)
        values = {
            item['value']: item['group']
            for item in response.data['categories']
        }
        self.assertEqual(values['investment'], 'wealth_building')
        self.assertEqual(values['investment_return'], 'investment_return')

    def test_category_metadata_requires_authentication(self):
        self.client.force_authenticate(user=None)

        response = self.client.get('/api/meta/transaction-categories/')

        self.assertEqual(response.status_code, 401)

    @override_settings(GEMINI_API_KEY='')
    def test_gemini_status_reports_missing_key(self):
        response = self.client.get('/api/meta/gemini-status/')

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data['configured'])
        self.assertTrue(response.data['sdk_import_ok'])
        self.assertEqual(response.data['sdk'], 'google-genai')
        self.assertFalse(response.data['text_generation_ok'])
        self.assertEqual(response.data['model'], 'gemini-2.5-flash')
        self.assertEqual(response.data['error_type'], 'configuration')

    @override_settings(
        GEMINI_API_KEY='test-key',
        GEMINI_MODEL='missing-model',
    )
    @patch('core.views.meta.gemini_status_probe')
    def test_gemini_status_reports_model_404(
        self,
        mocked_status,
    ):
        mocked_status.return_value = {
            'configured': True,
            'model': 'missing-model',
            'sdk': 'google-genai',
            'sdk_import_ok': True,
            'text_generation_ok': False,
            'available_models_sample': ['models/gemini-2.5-flash'],
            'error_type': 'model_not_found',
            'error_message': '404 models/missing-model is not found',
        }

        response = self.client.get('/api/meta/gemini-status/')

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['configured'])
        self.assertEqual(response.data['sdk'], 'google-genai')
        self.assertFalse(response.data['text_generation_ok'])
        self.assertEqual(response.data['error_type'], 'model_not_found')
        self.assertIn('404', response.data['error_message'])

    @override_settings(GEMINI_API_KEY='super-secret-test-key')
    @patch('core.views.meta.gemini_status_probe')
    def test_gemini_status_does_not_leak_api_key(self, mocked_status):
        mocked_status.return_value = {
            'configured': True,
            'model': 'gemini-2.5-flash',
            'sdk': 'google-genai',
            'sdk_import_ok': True,
            'text_generation_ok': False,
            'available_models_sample': [],
            'error_type': 'permission_denied',
            'error_message': 'API key [REDACTED_GEMINI_API_KEY] rejected',
        }

        response = self.client.get('/api/meta/gemini-status/')

        self.assertEqual(response.status_code, 200)
        self.assertNotIn(
            'super-secret-test-key',
            str(response.data)
        )

    @override_settings(GEMINI_API_KEY='')
    def test_analysis_falls_back_without_ai_key(self):
        Transaction.objects.create(
            user=self.user,
            category='income',
            date=date(2026, 5, 1),
            description='Salary',
            amount=100000
        )
        Transaction.objects.create(
            user=self.user,
            category='food',
            date=date(2026, 5, 2),
            description='Groceries',
            amount=25000
        )

        response = self.client.get('/api/analysis/?month=5&year=2026')

        self.assertEqual(response.status_code, 200)
        self.assertIn('summary', response.data)
        self.assertIn('financial_score', response.data)
        self.assertIn('quick_tips', response.data)

    def test_transactions_totals_keep_legacy_fields(self):
        Transaction.objects.create(
            user=self.user,
            category='income',
            date=date(2026, 5, 1),
            description='Salary',
            amount=50000
        )
        Transaction.objects.create(
            user=self.user,
            category='investment',
            date=date(2026, 5, 2),
            description='Fund purchase',
            amount=10000
        )

        response = self.client.get('/api/transactions/')

        self.assertEqual(response.status_code, 200)
        self.assertIn('total_income', response.data['totals'])
        self.assertIn('total_expenses', response.data['totals'])
        self.assertIn('net_amount', response.data['totals'])
        self.assertEqual(
            response.data['totals']['total_investments'],
            10000
        )

    def test_staff_transaction_api_is_user_scoped(self):
        staff = User.objects.create_user(
            username='staff-ledger-user',
            password='test-pass-123',
            is_staff=True
        )
        other = User.objects.create_user(
            username='other-ledger-user',
            password='test-pass-123'
        )
        Transaction.objects.create(
            user=staff,
            category='income',
            date=date(2026, 5, 1),
            description='Staff salary',
            amount=70000
        )
        Transaction.objects.create(
            user=other,
            category='income',
            date=date(2026, 5, 1),
            description='Other salary',
            amount=50000
        )

        self.client.force_authenticate(staff)
        response = self.client.get('/api/transactions/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['totals']['total_income'], 70000)
        descriptions = {
            item['description']
            for item in response.data['results']
        }
        self.assertIn('Staff salary', descriptions)
        self.assertNotIn('Other salary', descriptions)


class ReceiptWorkflowTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username='receipt-user',
            password='test-pass-123'
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def _image(self):
        return SimpleUploadedFile(
            'receipt.jpg',
            BytesIO(b'test-image').read(),
            content_type='image/jpeg'
        )

    @override_settings(GEMINI_API_KEY='test-key')
    @patch('core.views.image_to_transaction')
    def test_preview_returns_drafts_without_saving(self, mocked_extract):
        mocked_extract.return_value = [
            {
                'description': 'Coffee',
                'amount': 120,
                'date': '2026-05-10',
                'category': 'food',
            }
        ]

        response = self.client.post(
            '/api/image-to-transaction/preview/',
            {'image': self._image()},
            format='multipart'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 1)
        self.assertEqual(Transaction.objects.count(), 0)

    def test_commit_rejects_invalid_rows(self):
        response = self.client.post(
            '/api/image-to-transaction/commit/',
            {
                'transactions': [
                    {
                        'description': '',
                        'amount': -10,
                        'date': '2026-05-10',
                        'category': 'not-a-category',
                    }
                ]
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Transaction.objects.count(), 0)

    def test_commit_is_atomic_when_one_row_is_invalid(self):
        response = self.client.post(
            '/api/image-to-transaction/commit/',
            {
                'transactions': [
                    {
                        'description': 'Valid coffee',
                        'amount': 120,
                        'date': '2026-05-10',
                        'category': 'food',
                    },
                    {
                        'description': 'Invalid category',
                        'amount': 10,
                        'date': '2026-05-10',
                        'category': 'bad-category',
                    }
                ]
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Transaction.objects.count(), 0)

    def test_commit_saves_valid_reviewed_rows(self):
        response = self.client.post(
            '/api/image-to-transaction/commit/',
            {
                'transactions': [
                    {
                        'description': 'Reviewed coffee',
                        'amount': 120,
                        'date': '2026-05-10',
                        'category': 'food',
                        'is_recurring': False,
                    }
                ]
            },
            format='json'
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Transaction.objects.count(), 1)
        self.assertEqual(
            Transaction.objects.first().user,
            self.user
        )

    @override_settings(GEMINI_API_KEY='')
    def test_preview_missing_key_returns_safe_fallback(self):
        response = self.client.post(
            '/api/image-to-transaction/preview/',
            {'image': self._image()},
            format='multipart'
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data['success'])
        self.assertFalse(response.data['ai_available'])
        self.assertTrue(response.data['fallback_used'])
        self.assertEqual(response.data['drafts'], [])
        self.assertEqual(Transaction.objects.count(), 0)


class PortfolioPurchaseWorkflowTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username='portfolio-user',
            password='test-pass-123'
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_purchase_links_transaction_when_requested(self):
        response = self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Axis Bluechip Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': True,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 201)
        holding = Portfolio.objects.get()
        self.assertIsNotNone(holding.purchase_transaction)
        self.assertEqual(
            holding.purchase_transaction.category,
            'investment'
        )
        self.assertEqual(Transaction.objects.count(), 1)

    def test_purchase_skips_transaction_when_not_requested(self):
        response = self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'No Transaction Fund',
                'invested_amount': 5000,
                'units': 50,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 201)
        holding = Portfolio.objects.get()
        self.assertIsNone(holding.purchase_transaction)
        self.assertEqual(Transaction.objects.count(), 0)

    def test_purchase_rejects_future_date(self):
        response = self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Future Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2999-01-01',
                'create_transaction': False,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Portfolio.objects.count(), 0)

    def test_linked_purchase_transaction_delete_is_blocked(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Linked Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': True,
            },
            format='json'
        )
        transaction = Transaction.objects.get()

        response = self.client.delete(
            f'/api/transactions/{transaction.id}/'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('linked to a portfolio holding', response.data['error'])
        self.assertEqual(Transaction.objects.count(), 1)

    def test_unlinked_transaction_delete_updates_snapshot(self):
        transaction = Transaction.objects.create(
            user=self.user,
            category='food',
            date=date(2026, 5, 13),
            description='Dinner',
            amount=500
        )

        response = self.client.delete(
            f'/api/transactions/{transaction.id}/'
        )
        snapshot = self.client.get(
            '/api/financial-snapshot/?month=5&year=2026'
        )

        self.assertEqual(response.status_code, 204)
        self.assertEqual(Transaction.objects.count(), 0)
        self.assertEqual(snapshot.data['cash_flow']['spending'], 0)

    def test_partial_sell_reduces_holding_and_records_gain(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Partial Sell Fund',
                'invested_amount': 10000,
                'current_value': 12000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': True,
            },
            format='json'
        )
        holding = Portfolio.objects.get()

        response = self.client.post(
            f'/api/portfolio/{holding.id}/sell/',
            {
                'sell_units': 40,
                'sell_price': 150,
                'sell_date': '2026-05-13',
                'create_transaction': True,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        holding.refresh_from_db()
        self.assertEqual(holding.units, 60)
        self.assertEqual(holding.invested_amount, 6000)
        self.assertEqual(holding.current_value, 7200)
        self.assertEqual(PortfolioSale.objects.count(), 1)
        sale = PortfolioSale.objects.get()
        self.assertEqual(sale.sale_value, 6000)
        self.assertEqual(sale.cost_basis, 4000)
        self.assertEqual(sale.realized_gain, 2000)
        self.assertIsNotNone(sale.linked_transaction)
        self.assertEqual(
            sale.linked_transaction.category,
            'investment_return'
        )

    def test_sale_transaction_does_not_count_as_normal_income(self):
        Transaction.objects.create(
            user=self.user,
            category='income',
            date=date(2026, 5, 1),
            description='Salary',
            amount=50000
        )
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Sale Income Guard Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()

        sell_response = self.client.post(
            f'/api/portfolio/{holding.id}/sell/',
            {
                'sell_units': 10,
                'sell_price': 150,
                'sell_date': '2026-05-13',
                'create_transaction': True,
            },
            format='json'
        )
        snapshot = self.client.get(
            '/api/financial-snapshot/?month=5&year=2026'
        )
        transactions = self.client.get('/api/transactions/')

        self.assertEqual(sell_response.status_code, 200)
        self.assertEqual(snapshot.data['cash_flow']['income'], 50000)
        self.assertEqual(
            snapshot.data['cash_flow']['investment_returns'],
            1500
        )
        self.assertEqual(
            snapshot.data['realized_gains']['realized_gain'],
            500
        )
        self.assertEqual(
            transactions.data['totals']['total_income'],
            50000
        )
        self.assertEqual(
            transactions.data['totals']['total_investment_returns'],
            1500
        )

    def test_full_sell_closes_holding(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Full Sell Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()

        response = self.client.post(
            f'/api/portfolio/{holding.id}/sell/',
            {
                'sell_units': 100,
                'sell_price': 90,
                'sell_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['holding_closed'])
        self.assertEqual(Portfolio.objects.count(), 0)
        self.assertEqual(PortfolioSale.objects.count(), 1)
        self.assertEqual(PortfolioSale.objects.get().realized_gain, -1000)

    def test_sell_rejects_more_units_than_owned(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Oversell Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()

        response = self.client.post(
            f'/api/portfolio/{holding.id}/sell/',
            {
                'sell_units': 101,
                'sell_price': 100,
                'sell_date': '2026-05-13',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Portfolio.objects.get().units, 100)
        self.assertEqual(PortfolioSale.objects.count(), 0)

    def test_sell_rejects_future_date(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Future Sell Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()

        response = self.client.post(
            f'/api/portfolio/{holding.id}/sell/',
            {
                'sell_units': 10,
                'sell_price': 100,
                'sell_date': '2999-01-01',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(PortfolioSale.objects.count(), 0)

    def test_sell_is_user_scoped(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Private Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()
        other = User.objects.create_user(
            username='portfolio-other',
            password='test-pass-123'
        )
        self.client.force_authenticate(other)

        response = self.client.post(
            f'/api/portfolio/{holding.id}/sell/',
            {
                'sell_units': 10,
                'sell_price': 100,
                'sell_date': '2026-05-13',
            },
            format='json'
        )
        list_response = self.client.get('/api/portfolio/sales/')

        self.assertEqual(response.status_code, 404)
        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(len(list_response.data), 0)

    def test_delete_holding_is_user_scoped(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Private Delete Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()
        other = User.objects.create_user(
            username='portfolio-delete-other',
            password='test-pass-123'
        )
        self.client.force_authenticate(other)

        response = self.client.delete(
            f'/api/portfolio/{holding.id}/'
        )

        self.assertEqual(response.status_code, 404)
        self.assertTrue(Portfolio.objects.filter(id=holding.id).exists())

    def test_delete_holding_can_delete_only_linked_purchase_transaction(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Delete Linked Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': True,
            },
            format='json'
        )
        unrelated = Transaction.objects.create(
            user=self.user,
            category='food',
            date=date(2026, 5, 13),
            description='Keep me',
            amount=100
        )
        holding = Portfolio.objects.get()

        response = self.client.delete(
            (
                f'/api/portfolio/{holding.id}/'
                '?delete_linked_transaction=true'
            )
        )

        self.assertEqual(response.status_code, 204)
        self.assertEqual(Portfolio.objects.count(), 0)
        self.assertEqual(Transaction.objects.count(), 1)
        self.assertTrue(Transaction.objects.filter(id=unrelated.id).exists())

    def test_delete_holding_rejects_invalid_delete_linked_flag(self):
        self.client.post(
            '/api/portfolio/purchase/',
            {
                'scheme_name': 'Flag Fund',
                'invested_amount': 10000,
                'units': 100,
                'purchase_date': '2026-05-13',
                'create_transaction': False,
            },
            format='json'
        )
        holding = Portfolio.objects.get()

        response = self.client.delete(
            f'/api/portfolio/{holding.id}/?delete_linked_transaction=maybe'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Portfolio.objects.count(), 1)

    def test_unrealized_gain_can_be_positive_negative_or_zero(self):
        for name, invested, current in [
            ('Gain Fund', 10000, 12500),
            ('Loss Fund', 10000, 8000),
            ('Flat Fund', 10000, 10000),
        ]:
            self.client.post(
                '/api/portfolio/purchase/',
                {
                    'scheme_name': name,
                    'invested_amount': invested,
                    'current_value': current,
                    'units': 100,
                    'purchase_date': '2026-05-13',
                    'create_transaction': False,
                },
                format='json'
            )

        snapshot = self.client.get(
            '/api/financial-snapshot/?month=5&year=2026'
        )

        self.assertEqual(snapshot.status_code, 200)
        self.assertEqual(
            snapshot.data['portfolio']['unrealized_gain'],
            500
        )


class SIPPlanAPITests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username='sip-user',
            password='test-pass-123'
        )
        self.other_user = User.objects.create_user(
            username='other-sip-user',
            password='test-pass-123'
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_create_sip_plan_defaults_and_validates(self):
        response = self.client.post(
            '/api/sip-plans/',
            {
                'monthly_amount': '5000.00',
                'goal': 'Wealth Creation',
                'investment_horizon': 10,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['status'], SIPPlan.STATUS_ACTIVE)
        self.assertEqual(response.data['risk_level'], 'Moderate')
        self.assertEqual(response.data['start_date'], date.today().isoformat())
        self.assertEqual(SIPPlan.objects.get().user, self.user)
        self.assertEqual(Transaction.objects.count(), 1)
        transaction = Transaction.objects.get()
        self.assertEqual(transaction.user, self.user)
        self.assertEqual(transaction.category, 'investment')
        self.assertEqual(transaction.description, 'SIP - Wealth Creation')
        self.assertTrue(transaction.is_recurring)

    def test_create_sip_plan_rejects_invalid_amount_and_horizon(self):
        response = self.client.post(
            '/api/sip-plans/',
            {
                'monthly_amount': '0.00',
                'goal': 'Wealth Creation',
                'investment_horizon': 0,
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(SIPPlan.objects.count(), 0)

    def test_list_update_delete_are_user_scoped(self):
        own_plan = SIPPlan.objects.create(
            user=self.user,
            monthly_amount=5000,
            goal='Own goal',
            risk_level='Moderate',
            investment_horizon=10,
            start_date=date.today()
        )
        other_plan = SIPPlan.objects.create(
            user=self.other_user,
            monthly_amount=7000,
            goal='Other goal',
            risk_level='High',
            investment_horizon=8,
            start_date=date.today()
        )

        list_response = self.client.get('/api/sip-plans/')
        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(len(list_response.data), 1)
        self.assertEqual(list_response.data[0]['id'], own_plan.id)

        update_response = self.client.patch(
            f'/api/sip-plans/{own_plan.id}/',
            {'status': SIPPlan.STATUS_PAUSED},
            format='json'
        )
        self.assertEqual(update_response.status_code, 200)
        own_plan.refresh_from_db()
        self.assertEqual(own_plan.status, SIPPlan.STATUS_PAUSED)

        other_update_response = self.client.patch(
            f'/api/sip-plans/{other_plan.id}/',
            {'status': SIPPlan.STATUS_PAUSED},
            format='json'
        )
        self.assertEqual(other_update_response.status_code, 404)

        delete_response = self.client.delete(
            f'/api/sip-plans/{own_plan.id}/'
        )
        self.assertEqual(delete_response.status_code, 204)
        self.assertTrue(
            SIPPlan.objects.filter(id=other_plan.id).exists()
        )

    @override_settings(GEMINI_API_KEY='')
    def test_sip_recommendation_missing_key_returns_fallback(self):
        response = self.client.post(
            '/api/sip/recommend/',
            {
                'age': 28,
                'profession': 'Engineer',
                'monthly_income': 100000,
                'monthly_expenses': 40000,
                'risk_tolerance': 'Moderate',
                'investment_horizon': 10,
                'investment_goal': 'Wealth Creation',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data['ai_available'])
        self.assertTrue(response.data['fallback_used'])
        self.assertIn('amount', response.data)
        self.assertIn('reasoning', response.data)


class RecommendationSessionAPITests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username='session-user',
            password='test-pass-123'
        )
        self.other_user = User.objects.create_user(
            username='other-session-user',
            password='test-pass-123'
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_create_session_defaults_score_version(self):
        response = self.client.post(
            '/api/recommendation-sessions/',
            {
                'input_profile': {
                    'investment_goal': 'Wealth Creation'
                },
                'output_recommendations': [
                    {'scheme_name': 'Fund A'}
                ],
            },
            format='json'
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['score_version'], 'v1')
        self.assertEqual(
            RecommendationSession.objects.get().user,
            self.user
        )

    def test_create_session_requires_payloads(self):
        response = self.client.post(
            '/api/recommendation-sessions/',
            {'input_profile': {'investment_goal': 'Missing output'}},
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(RecommendationSession.objects.count(), 0)

    def test_create_session_rejects_empty_json_payloads(self):
        response = self.client.post(
            '/api/recommendation-sessions/',
            {
                'input_profile': {},
                'output_recommendations': [],
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(RecommendationSession.objects.count(), 0)

    def test_list_and_detail_are_user_scoped(self):
        own_session = RecommendationSession.objects.create(
            user=self.user,
            input_profile={'investment_goal': 'Own'},
            output_recommendations=[{'scheme_name': 'Own Fund'}],
        )
        other_session = RecommendationSession.objects.create(
            user=self.other_user,
            input_profile={'investment_goal': 'Other'},
            output_recommendations=[{'scheme_name': 'Other Fund'}],
        )

        list_response = self.client.get('/api/recommendation-sessions/')
        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(len(list_response.data), 1)
        self.assertEqual(list_response.data[0]['id'], own_session.id)

        detail_response = self.client.get(
            f'/api/recommendation-sessions/{own_session.id}/'
        )
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(detail_response.data['id'], own_session.id)

        other_detail_response = self.client.get(
            f'/api/recommendation-sessions/{other_session.id}/'
        )
        self.assertEqual(other_detail_response.status_code, 404)

    def test_delete_session_is_user_scoped(self):
        own_session = RecommendationSession.objects.create(
            user=self.user,
            input_profile={'investment_goal': 'Own'},
            output_recommendations=[{'scheme_name': 'Own Fund'}],
        )
        other_session = RecommendationSession.objects.create(
            user=self.other_user,
            input_profile={'investment_goal': 'Other'},
            output_recommendations=[{'scheme_name': 'Other Fund'}],
        )

        delete_other = self.client.delete(
            f'/api/recommendation-sessions/{other_session.id}/'
        )
        delete_own = self.client.delete(
            f'/api/recommendation-sessions/{own_session.id}/'
        )

        self.assertEqual(delete_other.status_code, 404)
        self.assertEqual(delete_own.status_code, 204)
        self.assertFalse(
            RecommendationSession.objects.filter(id=own_session.id).exists()
        )
        self.assertTrue(
            RecommendationSession.objects.filter(id=other_session.id).exists()
        )


class RecommendationEngineDatasetTests(APITestCase):

    def test_dataset_merge_provides_names_and_metadata(self):
        df = load_and_process_data()

        self.assertGreater(len(df), 0)
        self.assertIn('scheme_name', df.columns)
        self.assertIn('nav', df.columns)
        self.assertIn('average_aum_cr', df.columns)
        self.assertEqual(
            int((df['scheme_name'].fillna('').str.strip() == '').sum()),
            0
        )
        self.assertEqual(
            int(df['scheme_name'].duplicated().sum()),
            0
        )

    def test_recommendations_are_named_deduped_and_profile_sensitive(self):
        df = load_and_process_data()

        aggressive_risk = calculate_user_risk_score(
            user_age=25,
            monthly_income=120000,
            monthly_expenses=30000,
            investment_horizon=15,
            investment_goal='Wealth Creation'
        )
        conservative_risk = calculate_user_risk_score(
            user_age=58,
            monthly_income=70000,
            monthly_expenses=55000,
            investment_horizon=2,
            investment_goal='Retirement'
        )

        aggressive = recommend_funds(
            df,
            aggressive_risk,
            15,
            'Wealth Creation',
            'SIP',
            25
        )
        conservative = recommend_funds(
            df,
            conservative_risk,
            2,
            'Retirement',
            'Lumpsum',
            58
        )

        self.assertGreater(len(aggressive), 0)
        self.assertGreater(len(conservative), 0)
        self.assertEqual(
            len({item['scheme_name'] for item in aggressive}),
            len(aggressive)
        )
        self.assertTrue(
            all(item['scheme_name'] for item in aggressive)
        )
        self.assertNotEqual(
            [item['scheme_name'] for item in aggressive],
            [item['scheme_name'] for item in conservative]
        )
        self.assertTrue(
            all(item.get('recommendation_reason') for item in aggressive)
        )

    @override_settings(GEMINI_API_KEY='')
    def test_recommendation_endpoint_returns_deduped_fallback_explanations(self):
        user = User.objects.create_user(
            username='recommend-user',
            password='test-pass-123'
        )
        client = APIClient()
        client.force_authenticate(user)

        response = client.post(
            '/api/recommendations/',
            {
                'user_age': 30,
                'monthly_income': 100000,
                'monthly_expenses': 40000,
                'investment_horizon': 10,
                'investment_goal': 'Wealth Creation',
                'investment_type': 'SIP',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertGreater(len(response.data), 0)
        names = [item['scheme_name'] for item in response.data]
        self.assertEqual(len(names), len(set(names)))
        self.assertTrue(all(names))
        self.assertTrue(
            all(item.get('ai_explanation') for item in response.data)
        )

    def test_gemini_helper_returns_structured_fallback_without_key(self):
        result = generate_gemini_response(
            'Return JSON',
            api_key='',
            fallback={
                'content': 'fallback',
                'deterministic_insights': ['fallback insight'],
            }
        )

        self.assertFalse(result['ai_available'])
        self.assertTrue(result['fallback_used'])
        self.assertEqual(result['content'], 'fallback')
        self.assertEqual(
            result['deterministic_insights'],
            ['fallback insight']
        )

    def test_json_extraction_recovers_fenced_payload(self):
        parsed = extract_json_payload(
            '```json\n{"insights": ["ok"]}\n```'
        )

        self.assertEqual(parsed['insights'], ['ok'])

    @override_settings(GEMINI_API_KEY='')
    def test_receipt_parse_missing_key_returns_structured_fallback(self):
        result = analyze_receipt_image(
            b'not-a-real-image',
            mime_type='image/jpeg'
        )

        self.assertFalse(result['ai_available'])
        self.assertTrue(result['fallback_used'])
        self.assertEqual(result['transactions'], [])

    @override_settings(GEMINI_API_KEY='test-key')
    @patch('core.services.gemini_client.get_client')
    def test_malformed_gemini_json_returns_fallback(self, mocked_client):
        class Response:
            text = 'not json'

        mocked_client.return_value.models.generate_content.return_value = (
            Response()
        )

        result = generate_gemini_json(
            'Return JSON',
            retries=0,
            fallback={'summary': 'fallback summary'}
        )

        self.assertFalse(result['ai_available'])
        self.assertTrue(result['fallback_used'])
        self.assertEqual(result['summary'], 'fallback summary')

    @override_settings(GEMINI_API_KEY='test-key')
    @patch('core.services.gemini_client.get_client')
    @patch('core.services.gemini_client.time.sleep')
    def test_gemini_timeout_returns_fallback(self, mocked_sleep, mocked_client):
        mocked_client.return_value.models.generate_content.side_effect = (
            TimeoutError()
        )

        result = safe_generate_content(
            'Return text',
            retries=0,
            fallback={'summary': 'timeout fallback'}
        )

        self.assertFalse(result['ai_available'])
        self.assertTrue(result['fallback_used'])
        self.assertEqual(result['error_type'], 'timeout')
        self.assertEqual(result['summary'], 'timeout fallback')
