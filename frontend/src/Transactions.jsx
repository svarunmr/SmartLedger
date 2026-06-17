import React, { useState } from "react";

import { Download, Filter, Plus } from "lucide-react";

import { useAuth } from "./AuthContext";

import {
  downloadTransactionsPDF,
} from "./services/transactionService";

import { useTransactions } from "./hooks/useTransactions";

import {
  SearchBar,
  FiltersSidebar,
  FilterSummary,
  PaginationInfo,
  TransactionTable,
  PaginationControls,
  TotalsSummary,
  DownloadModal,
  PageLayout,
  PremiumButton,
  DashboardCard,
} from "./components";

import TransactionDetailModal from "./components/transactions/TransactionDetailModal";

import { navigateTo } from "./utils/helpers";

const Transactions = () => {

  const { isAuthenticated } =
    useAuth();

  const {

    transactions,

    loading,

    error,

    setError,

    currentPage,

    totalPages,

    totalCount,

    pageSize,

    searchTerm,

    searchInput,

    categoryFilter,

    sortBy,

    sortOrder,

    dateFrom,

    dateTo,

    amountMin,

    amountMax,

    totals,

    fetchTransactions,

    handleSearchChange,

    handleSearchSubmit,

    handleCategoryFilterChange,

    handleSortChange,

    clearFilters,

    handlePageChange,

    setCurrentPage,

    setDateFrom,

    setDateTo,

    setAmountMin,

    setAmountMax,

  } = useTransactions(
    isAuthenticated
  );

  const [
    selectedTransaction,
    setSelectedTransaction,
  ] = useState(null);

  const [
    isModalOpen,
    setIsModalOpen,
  ] = useState(false);

  const [
    isDownloadModalOpen,
    setIsDownloadModalOpen,
  ] = useState(false);

  const [
    downloading,
    setDownloading,
  ] = useState(false);

  const [
    showFilters,
    setShowFilters,
  ] = useState(false);

  const handleTransactionClick = (
    transaction
  ) => {

    setSelectedTransaction(
      transaction
    );

    setIsModalOpen(true);
  };

  const handleCloseModal = () => {

    setIsModalOpen(false);

    setSelectedTransaction(null);
  };

  const handleTransactionUpdate = () => {

    fetchTransactions();
  };

  const handleTransactionDelete = () => {

    fetchTransactions();
  };

  const handleDownloadClick = () => {

    setIsDownloadModalOpen(true);
  };

  const handleDownloadModalClose = () => {

    setIsDownloadModalOpen(false);
  };

  const handleDownload = async (
    formData
  ) => {

    try {

      setDownloading(true);

      const response =
        await downloadTransactionsPDF(
            formData.year,
            formData.month
          );

      const blob = new Blob(
        [response.data],
        {
          type: "application/pdf",
        }
      );

      const url =
        window.URL.createObjectURL(
          blob
        );

      const link =
        document.createElement("a");

      link.href = url;

      const filename =
        `${formData.filename}_${formData.year}_${formData.month
          .toString()
          .padStart(2, "0")}.pdf`;

      link.setAttribute(
        "download",
        filename
      );

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );

      setIsDownloadModalOpen(false);

    } catch (error) {

      console.error(
        "Download failed:",
        error
      );

      if (
        error.response?.status === 404
      ) {

        setError(
          `No transactions found for ${formData.year}-${formData.month
            .toString()
            .padStart(2, "0")}`
        );

      } else {

        setError(
          "Failed to download PDF."
        );
      }

      setTimeout(
        () => setError(null),
        5000
      );

    } finally {

      setDownloading(false);
    }
  };

  return (

  <PageLayout
    title="Transactions"
    subtitle="
      Track, filter, and manage
      your financial activity.
    "
    actions={
      <>

        <PremiumButton
          variant="success"
          onClick={handleDownloadClick}
          disabled={downloading}
          icon={<Download className="h-4 w-4" />}
        >

          {downloading
            ? "Downloading..."
            : "Download PDF"}

        </PremiumButton>

        <PremiumButton
          onClick={() =>
            navigateTo(
              "/add-transactions"
            )
          }
          icon={<Plus className="h-4 w-4" />}
        >

          Add Transaction

        </PremiumButton>

      </>
    }
  >

    {/* SEARCH + FILTER */}

    <DashboardCard>

      <div className="space-y-5">

        <div
          className="
            flex
            flex-col
            lg:flex-row
            gap-4
          "
        >

          {/* SEARCH */}

          <div className="flex-1">

            <SearchBar
              searchInput={
                searchInput
              }
              handleSearchChange={
                handleSearchChange
              }
              handleSearchSubmit={
                handleSearchSubmit
              }
            />

          </div>

          {/* FILTER BUTTON */}

          <PremiumButton
            variant={
              showFilters
                ? "primary"
                : "secondary"
            }
            onClick={() =>
              setShowFilters(
                !showFilters
              )
            }
            icon={
              <Filter
                className="
                  w-5
                  h-5
                "
              />
            }
          >

            Filters

          </PremiumButton>

        </div>

        {/* FILTERS */}

        {showFilters && (

          <FiltersSidebar

            categoryFilter={
              categoryFilter
            }

            handleCategoryFilterChange={
              handleCategoryFilterChange
            }

            dateFrom={dateFrom}

            dateTo={dateTo}

            setDateFrom={
              setDateFrom
            }

            setDateTo={
              setDateTo
            }

            amountMin={
              amountMin
            }

            amountMax={
              amountMax
            }

            setAmountMin={
              setAmountMin
            }

            setAmountMax={
              setAmountMax
            }

            sortBy={sortBy}

            sortOrder={
              sortOrder
            }

            handleSortChange={
              handleSortChange
            }

            clearFilters={
              clearFilters
            }

            setCurrentPage={
              setCurrentPage
            }
          />

        )}

      </div>

    </DashboardCard>

    {/* ERROR */}

    {error && (

      <div
        className="
          rounded-2xl
          border
          border-rose-500/20
          bg-rose-500/10
          p-5
          text-rose-300
        "
      >

        {error}

      </div>

    )}

    {/* TOTALS */}

    <TotalsSummary
      totals={totals}
      loading={loading}
    />

    {/* FILTER SUMMARY */}

    <FilterSummary

      searchTerm={searchTerm}

      categoryFilter={
        categoryFilter
      }

      dateFrom={dateFrom}

      dateTo={dateTo}

      amountMin={amountMin}

      amountMax={amountMax}

      sortBy={sortBy}

      sortOrder={sortOrder}
    />

    {/* TABLE */}

    <DashboardCard
      title="Transaction History"
      subtitle="
        Complete financial records
        and activity logs.
      "
    >

      <div className="space-y-6">

        {/* PAGINATION INFO */}

        <PaginationInfo

          currentPage={currentPage}

          pageSize={pageSize}

          totalCount={totalCount}

          totalPages={totalPages}
        />

        {/* TRANSACTIONS */}

        <TransactionTable

          transactions={transactions}

          loading={loading}

          sortBy={sortBy}

          sortOrder={sortOrder}

          handleSortChange={
            handleSortChange
          }

          onTransactionClick={
            handleTransactionClick
          }
        />

        {/* PAGINATION */}

        <PaginationControls

          currentPage={currentPage}

          totalPages={totalPages}

          handlePageChange={
            handlePageChange
          }
        />

      </div>

    </DashboardCard>

    {/* MODALS */}

    <TransactionDetailModal

      isOpen={isModalOpen}

      onClose={handleCloseModal}

      transaction={
        selectedTransaction
      }

      onUpdate={
        handleTransactionUpdate
      }

      onDelete={
        handleTransactionDelete
      }
    />

    <DownloadModal

      isOpen={
        isDownloadModalOpen
      }

      onClose={
        handleDownloadModalClose
      }

      onDownload={handleDownload}
      loading={downloading}
    />

  </PageLayout>
);
};

export default Transactions;
