from fpdf import FPDF
from fpdf.enums import XPos, YPos
from datetime import datetime

from core.constants import (
    INCOME_CATEGORIES,
    INVESTMENT_CATEGORIES,
    INVESTMENT_RETURN_CATEGORIES,
    SAVINGS_CATEGORIES,
    SPENDING_CATEGORIES,
    TAX_CATEGORIES,
    TRANSFER_CATEGORIES,
)


class TransactionPDF(FPDF):
    def header(self):
        """Add header to each page"""
        self.set_font('Helvetica', 'B', 16)
        self.cell(0, 10, 'SmartLedgerAI Monthly Transaction Report', border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='C')
        
        self.set_font('Helvetica', 'I', 10)
        self.cell(0, 6, '- Smarter Budgets, Better Habits.', border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='C')
        self.ln(8)
    
    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.cell(0, 10, f'Page {self.page_no()}', border=0, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')


def create_transaction_pdf(transactions, filename=None):

    if not transactions:
        raise ValueError("No transactions provided")
    
    if not filename:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"transaction_report_{timestamp}.pdf"
    
    if not filename.endswith('.pdf'):
        filename += '.pdf'
    
    pdf = TransactionPDF()
    pdf.add_page()
    
    pdf.set_font('Helvetica', 'B', 14)
    transactions = sorted(
        transactions,
        key=lambda item: item.get('date')
    )

    pdf.cell(0, 10, f"Transactions from {transactions[0].get('date')} to {transactions[-1].get('date')}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='C')
    pdf.ln(5)
    
    pdf.set_font('Helvetica', '', 10)
    pdf.cell(0, 10, f"Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='R')
    pdf.ln(5)
    
    total_income = sum(t['amount'] for t in transactions if t['category'].lower() in INCOME_CATEGORIES)
    total_spending = sum(t['amount'] for t in transactions if t['category'].lower() in SPENDING_CATEGORIES)
    total_investments = sum(t['amount'] for t in transactions if t['category'].lower() in INVESTMENT_CATEGORIES)
    total_investment_returns = sum(t['amount'] for t in transactions if t['category'].lower() in INVESTMENT_RETURN_CATEGORIES)
    total_savings = sum(t['amount'] for t in transactions if t['category'].lower() in SAVINGS_CATEGORIES)
    total_tax = sum(t['amount'] for t in transactions if t['category'].lower() in TAX_CATEGORIES)
    total_transfers = sum(t['amount'] for t in transactions if t['category'].lower() in TRANSFER_CATEGORIES)
    total_outflows = (
        total_spending +
        total_investments +
        total_savings +
        total_tax +
        total_transfers
    )
    net_amount = total_income + total_investment_returns - total_outflows
    
    pdf.set_font('Helvetica', 'B', 12)
    pdf.cell(0, 10, 'Summary', border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.set_font('Helvetica', '', 10)

    pdf.cell(0, 8, f"Total Income: INR {total_income:,.2f}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.cell(0, 8, f"Consumption Spending: INR {total_spending:,.2f}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.cell(0, 8, f"Investments: INR {total_investments:,.2f}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.cell(0, 8, f"Investment Returns: INR {total_investment_returns:,.2f}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.cell(0, 8, f"Net Cash Flow: INR {net_amount:,.2f}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.cell(0, 8, f"Total Transactions: {len(transactions)}", border=0, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='L')
    pdf.ln(10)
    
    pdf.set_font('Helvetica', 'B', 10)

    pdf.cell(30, 10, 'Date', border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
    pdf.cell(85, 10, 'Description', border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
    pdf.cell(35, 10, 'Amount (INR)', border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
    pdf.cell(40, 10, 'Category', border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='C')
    
    pdf.set_font('Helvetica', '', 9)
    
    for transaction in transactions:

        if pdf.get_y() > 250:
            pdf.add_page()

            pdf.set_font('Helvetica', 'B', 10)
            pdf.cell(30, 10, 'Date', border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
            pdf.cell(85, 10, 'Description', border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
            pdf.cell(35, 10, 'Amount (INR)', border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
            pdf.cell(40, 10, 'Category', border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='C')
            pdf.set_font('Helvetica', '', 9)
        
        date_str = transaction.get('date', 'N/A')
        if isinstance(date_str, datetime):
            date_str = date_str.strftime('%Y-%m-%d')
        
        description = transaction.get('description', 'N/A')
        if len(description) > 50:
            description = description[:47] + "..."
        
        amount = transaction.get('amount', 0)
        amount_str = f"{amount:,.2f}"
        
        category = transaction.get('category', 'N/A').title()
        
        is_positive = category.lower() in (
            INCOME_CATEGORIES | INVESTMENT_RETURN_CATEGORIES
        )
        if is_positive:
            pdf.set_text_color(0, 128, 0)
        else:
            pdf.set_text_color(255, 0, 0)
        
        pdf.cell(30, 8, date_str, border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='C')
        pdf.set_text_color(0, 0, 0)
        pdf.cell(85, 8, description, border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='L')
        
        if is_positive:
            pdf.set_text_color(0, 128, 0)
        else:
            pdf.set_text_color(255, 0, 0)

        pdf.cell(35, 8, amount_str, border=1, new_x=XPos.RIGHT, new_y=YPos.TOP, align='R')
        
        pdf.set_text_color(0, 0, 0)
        pdf.cell(40, 8, category, border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT, align='C')
    
    return bytes(pdf.output())
