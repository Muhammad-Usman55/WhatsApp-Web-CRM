import { useEffect, useState } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Send, Users, Bot, TrendingUp, MessageSquare, Clock, ArrowRight } from 'lucide-react';
import { db } from '../../db/database';

export function DashboardPage() {
  const [stats, setStats] = useState({
    totalContacts: 0,
    totalCampaigns: 0,
    messagesSent: 0,
    activeCampaigns: 0,
  });

  useEffect(() => {
    async function loadStats() {
      const totalContacts = await db.contacts.count();
      const totalCampaigns = await db.campaigns.count();
      const activeCampaigns = await db.campaigns
        .where('status')
        .equals('running')
        .count();
      const messages = await db.campaignMessages
        .where('status')
        .equals('sent')
        .count();
      setStats({
        totalContacts,
        totalCampaigns,
        messagesSent: messages,
        activeCampaigns,
      });
    }
    loadStats();
  }, []);

  const statCards = [
    { label: 'Total Contacts', value: stats.totalContacts, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/30', ring: 'group-hover:ring-blue-200 dark:group-hover:ring-blue-800' },
    { label: 'Campaigns', value: stats.totalCampaigns, icon: Send, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/30', ring: 'group-hover:ring-green-200 dark:group-hover:ring-green-800' },
    { label: 'Messages Sent', value: stats.messagesSent, icon: MessageSquare, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/30', ring: 'group-hover:ring-purple-200 dark:group-hover:ring-purple-800' },
    { label: 'Active Campaigns', value: stats.activeCampaigns, icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/30', ring: 'group-hover:ring-orange-200 dark:group-hover:ring-orange-800' },
  ];

  return (
    <div className="space-y-6">
      <div className="animate-fade-in-up">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Welcome Back</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Here's your WhatsApp CRM overview</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div key={stat.label} className={`animate-fade-in-up stagger-${i + 1}`}>
            <Card className="group">
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                    <p className="text-2xl font-bold mt-1 text-gray-900 dark:text-gray-100 transition-colors duration-200 group-hover:text-whatsapp-dark dark:group-hover:text-whatsapp-green">{stat.value}</p>
                  </div>
                  <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center ring-2 ring-transparent ${stat.ring} transition-all duration-300 group-hover:scale-110`}>
                    <stat.icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="animate-fade-in-up stagger-5">
          <Card>
            <CardContent>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                <span className="text-gray-900 dark:text-gray-100">Quick Actions</span>
              </h3>
              <div className="space-y-3">
                {[
                  { href: '#/campaigns', title: 'Create New Campaign', desc: 'Start sending messages to your contacts' },
                  { href: '#/contacts', title: 'Import Contacts', desc: 'Upload a CSV file with your contacts' },
                  { href: '#/ai', title: 'Generate AI Message', desc: 'Use AI to craft the perfect message' },
                ].map((action, i) => (
                  <a
                    key={action.href}
                    href={action.href}
                    className={`group/action flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-whatsapp-green dark:hover:border-whatsapp-green hover:bg-whatsapp-green/5 transition-all duration-200 hover:shadow-sm animate-slide-up stagger-${i + 6}`}
                  >
                    <div>
                      <p className="font-medium text-sm text-gray-900 dark:text-gray-100 group-hover/action:text-whatsapp-dark dark:group-hover/action:text-whatsapp-green transition-colors">{action.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{action.desc}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover/action:text-whatsapp-green group-hover/action:translate-x-1 transition-all duration-200" />
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="animate-fade-in-up stagger-6">
          <Card>
            <CardContent>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Bot className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                <span className="text-gray-900 dark:text-gray-100">Getting Started</span>
              </h3>
              <div className="space-y-3">
                {[
                  { num: 1, title: 'Add your Gemini API key', desc: 'Go to Settings and enter your Google Gemini API key' },
                  { num: 2, title: 'Import your contacts', desc: 'Upload a CSV or add contacts manually' },
                  { num: 3, title: 'Open WhatsApp Web', desc: "Make sure you're logged in to web.whatsapp.com" },
                  { num: 4, title: 'Create your first campaign', desc: 'Write your message and start sending' },
                ].map((step) => (
                  <div key={step.num} className={`flex items-start gap-3 animate-fade-in-up stagger-${step.num + 3}`}>
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-whatsapp-green to-whatsapp-teal text-white text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                      {step.num}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{step.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
