import React, { useState } from 'react';
import { Download } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';

const months = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const DownloadModal = ({ isOpen, onClose, onDownload, loading = false }) => {
  const [formData, setFormData] = useState({
    filename: 'smartledger_transactions',
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  });

  if (!isOpen) return null;

  const years = Array.from(
    { length: 8 },
    (_, index) => new Date().getFullYear() - index
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: name === 'filename' ? value : Number(value),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onDownload(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Monthly PDF"
    >
      <p className="mb-5 text-sm text-zinc-500">
        Download a clean transaction report for a selected month.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="File name"
          type="text"
          name="filename"
          value={formData.filename}
          onChange={handleChange}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm text-zinc-300">
            Month
            <select
              name="month"
              value={formData.month}
              onChange={handleChange}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
            >
              {months.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm text-zinc-300">
            Year
            <select
              name="year"
              value={formData.year}
              onChange={handleChange}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-cyan-400"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} disabled={loading}>
            {!loading && <Download className="h-4 w-4" />}
            {loading ? 'Preparing...' : 'Download'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default DownloadModal;
