import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
      <div className="container mx-auto px-4 py-6">
        <div className="text-center text-sm text-gray-600 dark:text-gray-400">
          <p className="mb-2">
            {t('app.name')} - {t('app.description')}
          </p>
          <p className="text-xs">
            © {currentYear} 낭독하다. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
