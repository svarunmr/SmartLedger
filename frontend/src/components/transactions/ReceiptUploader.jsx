import React, { useRef, useState } from 'react';
import { ImageUp } from 'lucide-react';
import { transactionsAPI } from '../../api';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';

const ReceiptUploader = ({ onTransactionsParsed, loading, setLoading }) => {
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/webp',
    ];

    if (!validTypes.includes(file.type)) {
      setError('Upload a JPEG, PNG, or WebP receipt image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Receipt image must be smaller than 5MB.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response =
        await transactionsAPI.previewTransactionsFromImage(file);

      if (response.success && response.drafts?.length) {
        onTransactionsParsed(response.drafts);
      } else {
        setError(
          response.message ||
            response.error ||
            'No transactions were detected in this image.'
        );
      }
    } catch (err) {
      setError(
        err.code === 'ECONNABORTED'
          ? 'Receipt parsing timed out. Try a clearer image or try again in a moment.'
          :
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.response?.data?.error_message ||
          'Receipt parsing failed. Check your Gemini API key and try a clearer image.'
      );
    } finally {
      setLoading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-5">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileUpload}
        accept="image/jpeg,image/png,image/jpg,image/webp"
        className="hidden"
        disabled={loading}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-white">AI receipt upload</h3>
          <p className="mt-1 text-sm text-cyan-100/70">
            Upload a receipt, review extracted rows, then save them.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          loading={loading}
        >
          {!loading && <ImageUp className="h-4 w-4" />}
          {loading ? 'Reading receipt...' : 'Upload Receipt'}
        </Button>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorState message={error} />
        </div>
      )}
    </div>
  );
};

export default ReceiptUploader;
