import React, { useState } from 'react';
import { useTrackerStore } from '../../store/useTrackerStore';
import { Search, X } from 'lucide-react';

interface AdmissionFormProps {
  onSubmit: (sscGpa: number) => void;
  onCancel: () => void;
}

export function AdmissionForm({ onSubmit, onCancel }: AdmissionFormProps) {
  const { language } = useTrackerStore();
  const [sscGpa, setSscGpa] = useState<string>('');
  const [error, setError] = useState<string>('');

  const t = {
    title: language === 'EN' ? 'Enter SSC Information' : 'SSC এর তথ্য দিন',
    sscGpaLabel: language === 'EN' ? 'SSC GPA (Out of 5.00)' : 'SSC জিপিএ (৫.০০ এর মধ্যে)',
    submit: language === 'EN' ? 'Analyze Eligibility' : 'যোগ্যতা যাচাই করুন',
    cancel: language === 'EN' ? 'Cancel' : 'বাতিল করুন',
    errorInvalid: language === 'EN' ? 'Please enter a valid GPA between 0.00 and 5.00' : 'দয়া করে ০.০০ থেকে ৫.০০ এর মধ্যে সঠিক জিপিএ দিন'
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const gpa = parseFloat(sscGpa);
    if (isNaN(gpa) || gpa < 0 || gpa > 5) {
      setError(t.errorInvalid);
      return;
    }
    setError('');
    onSubmit(gpa);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4 text-white">{t.title}</h3>
        
        <div className="flex flex-col gap-2">
          <label className="text-sm text-slate-400 font-medium">{t.sscGpaLabel}</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="5"
            value={sscGpa}
            onChange={(e) => {
              setSscGpa(e.target.value);
              setError('');
            }}
            className="bg-surface-900/50 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
            placeholder="5.00"
            required
          />
          {error && <p className="text-red-400 text-sm mt-1">{error}</p>}
        </div>
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors font-medium flex items-center justify-center gap-2 flex-1 sm:flex-none"
        >
          <X className="w-4 h-4" /> {t.cancel}
        </button>
        <button
          type="submit"
          className="px-8 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-colors font-medium flex items-center justify-center gap-2 flex-1 sm:flex-none shadow-lg shadow-brand-500/20"
        >
          <Search className="w-4 h-4" /> {t.submit}
        </button>
      </div>
    </form>
  );
}
