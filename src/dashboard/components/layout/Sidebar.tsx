import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Send,
  Users,
  Bot,
  Settings,
  MessageSquare,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/campaigns', icon: Send, label: 'Campaigns' },
  { to: '/contacts', icon: Users, label: 'Contacts' },
  { to: '/ai', icon: Bot, label: 'AI Assistant' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col animate-slide-in-left">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3 group cursor-default">
          <div className="w-10 h-10 bg-gradient-to-br from-whatsapp-green to-whatsapp-teal rounded-xl flex items-center justify-center shadow-md shadow-whatsapp-green/20 transition-transform duration-300 group-hover:scale-110">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-900 dark:text-gray-100">WhatsApp CRM</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Sales & AI System</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item, i) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 animate-fade-in-up stagger-${i + 1} ${
                isActive
                  ? 'bg-whatsapp-green/10 text-whatsapp-dark dark:text-whatsapp-green shadow-sm border-l-[3px] border-whatsapp-green'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-gray-200 hover:translate-x-0.5 border-l-[3px] border-transparent'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-whatsapp-green animate-pulse-slow" />
          <p className="text-xs text-gray-400 dark:text-gray-500">v1.0.0 MVP</p>
        </div>
      </div>
    </aside>
  );
}
