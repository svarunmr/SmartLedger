import numpy as np

from scipy.optimize import minimize


class PortfolioService:

    @staticmethod
    def optimize_portfolio(recommended_funds):
        """
        Optimize portfolio allocation using
        Sharpe ratio maximization.

        Parameters:
        -----------
        recommended_funds : list[dict]

        Returns:
        --------
        dict
        """

        # =========================
        # VALIDATION
        # =========================
        if not recommended_funds:

            return {
                "allocation": [],
                "expected_return": 0,
                "portfolio_risk": 0,
                "sharpe_ratio": 0,
                "error": "No funds provided"
            }

        try:

            # =========================
            # EXTRACT RETURNS & RISK
            # =========================
            returns = np.array([
                float(
                    fund.get(
                        'returns_3yr',
                        0
                    )
                )
                for fund in recommended_funds
            ])

            stds = np.array([
                float(
                    fund.get(
                        'sd',
                        1
                    )
                )
                for fund in recommended_funds
            ])

            # Prevent divide-by-zero
            stds = np.where(
                stds == 0,
                1,
                stds
            )

            n = len(recommended_funds)

            # =========================
            # CORRELATION MATRIX
            # Simplified assumption
            # =========================
            corr_matrix = np.ones(
                (n, n)
            ) * 0.5

            np.fill_diagonal(
                corr_matrix,
                1
            )

            # =========================
            # COVARIANCE MATRIX
            # =========================
            cov_matrix = (
                np.outer(stds, stds)
                * corr_matrix
            )

            # =========================
            # RISK-FREE RATE
            # =========================
            risk_free_rate = 4.0

            # =========================
            # OBJECTIVE FUNCTION
            # Maximize Sharpe Ratio
            # =========================
            def objective(weights):

                portfolio_return = np.sum(
                    weights * returns
                )

                portfolio_std = np.sqrt(
                    np.dot(
                        weights.T,
                        np.dot(
                            cov_matrix,
                            weights
                        )
                    )
                )

                # Prevent divide-by-zero
                if portfolio_std == 0:
                    return 999999

                sharpe_ratio = (
                    (
                        portfolio_return -
                        risk_free_rate
                    )
                    /
                    portfolio_std
                )

                return -sharpe_ratio

            # =========================
            # CONSTRAINTS
            # Weights sum to 1
            # =========================
            constraints = (
                {
                    'type': 'eq',
                    'fun': lambda x:
                    np.sum(x) - 1
                }
            )

            # =========================
            # BOUNDS
            # =========================
            bounds = tuple(
                (0, 1)
                for _ in range(n)
            )

            # =========================
            # INITIAL WEIGHTS
            # =========================
            initial_weights = np.array(
                [1 / n] * n
            )

            # =========================
            # OPTIMIZATION
            # =========================
            result = minimize(
                objective,
                initial_weights,
                method='SLSQP',
                bounds=bounds,
                constraints=constraints
            )

            optimal_weights = result.x

            # =========================
            # ROUND TO NEAREST 5%
            # =========================
            rounded_weights = (
                np.round(
                    optimal_weights * 100 / 5
                ) * 5
            )

            # =========================
            # ENSURE TOTAL = 100
            # =========================
            adjustment = (
                100 -
                np.sum(rounded_weights)
            )

            if adjustment != 0:

                idx = np.argmax(
                    rounded_weights
                )

                rounded_weights[idx] += adjustment

            # =========================
            # FINAL METRICS
            # =========================
            final_weights = (
                rounded_weights / 100
            )

            portfolio_return = np.sum(
                final_weights * returns
            )

            portfolio_std = np.sqrt(
                np.dot(
                    final_weights.T,
                    np.dot(
                        cov_matrix,
                        final_weights
                    )
                )
            )

            sharpe_ratio = (
                (
                    portfolio_return -
                    risk_free_rate
                )
                /
                portfolio_std
            )

            # =========================
            # RESPONSE
            # =========================
            allocation_data = []

            for i, fund in enumerate(
                recommended_funds
            ):

                allocation_data.append({
                    "fund_name": fund.get(
                        "scheme_name",
                        "Unknown Fund"
                    ),

                    "allocation_percent":
                    float(
                        rounded_weights[i]
                    )
                })

            return {
                "allocation":
                    allocation_data,

                "expected_return":
                    round(
                        float(portfolio_return),
                        2
                    ),

                "portfolio_risk":
                    round(
                        float(portfolio_std),
                        2
                    ),

                "sharpe_ratio":
                    round(
                        float(sharpe_ratio),
                        2
                    )
            }

        except Exception as e:

            return {
                "allocation": [],
                "expected_return": 0,
                "portfolio_risk": 0,
                "sharpe_ratio": 0,
                "error": str(e)
            }

def optimize_portfolio(recommended_funds):

    return PortfolioService.optimize_portfolio(
        recommended_funds
    )