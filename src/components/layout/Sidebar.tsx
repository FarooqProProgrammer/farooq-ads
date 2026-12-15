'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BellRing,
  Lightbulb,
  LayoutDashboard,
  MessageCircle,
  Palette,
  Scale,
  Settings,
  Target,
  Workflow,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const navItems = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { title: 'Action Items', href: '/recommendations', icon: Target },
  { title: 'Opportunities', href: '/opportunities', icon: Lightbulb },
  { title: 'Workflow', href: '/workflow', icon: Workflow },
  { title: 'Budget Rebalancer', href: '/budget-rebalancer', icon: Scale },
  { title: 'Anomaly Alerts', href: '/anomaly-alerts', icon: BellRing },
  { title: 'Creative Workbench', href: '/creative-workbench', icon: Palette },
  { title: 'WhatsApp', href: '/whatsapp', icon: MessageCircle },
  { title: 'Settings', href: '/settings', icon: Settings },
] as const;

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onClose} />}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 h-screen w-64 border-r bg-white transition-transform md:relative md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4 md:hidden">
          <div className="flex items-center gap-2 text-xl font-bold">
            <Activity className="h-5 w-5" /> Menu
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu">
            <X className="h-6 w-6" />
          </Button>
        </div>

        <nav className="space-y-2 p-4">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center space-x-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.title}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
