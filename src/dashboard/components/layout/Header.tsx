import { useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/campaigns': 'Campaigns',
  '/contacts': 'Contacts',
  '/ai': 'AI Assistant',
  '/settings': 'Settings',
};

export function Header() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Dashboard';

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between animate-fade-in-down">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
      <div className="flex items-center gap-4">
        <button className="relative p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200 hover:scale-105 active:scale-95">
          <Bell className="w-5 h-5" />
        </button>
        <div className="w-8 h-8 bg-gradient-to-br from-whatsapp-green to-whatsapp-teal rounded-full flex items-center justify-center shadow-sm transition-all duration-300 hover:shadow-glow-green hover:scale-110 cursor-pointer">
          <span className="text-white text-xs font-bold">WA</span>
        </div>
      </div>
    </header>
  );
}
