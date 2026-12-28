'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BellRing,
  FileText,
  Users,
  Lightbulb,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Palette,
  Scale,
  Settings,
  Target,
  Workflow,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const navItems = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, group: 'Overview' },
  { title: 'Campaigns', href: '/campaigns', icon: Megaphone, group: 'Overview' },
  { title: 'Clients', href: '/clients', icon: Users, group: 'Agency' },
  { title: 'Invoices', href: '/invoices', icon: FileText, group: 'Agency' },
  { title: 'Action Items', href: '/recommendations', icon: Target, group: 'Act' },
  { title: 'Opportunities', href: '/opportunities', icon: Lightbulb, group: 'Act' },
  { title: 'Workflow', href: '/workflow', icon: Workflow, group: 'Act' },
  { title: 'Budget Rebalancer', href: '/budget-rebalancer', icon: Scale, group: 'Automate' },
  { title: 'Anomaly Alerts', href: '/anomaly-alerts', icon: BellRing, group: 'Automate' },
  { title: 'Creative Workbench', href: '/creative-workbench', icon: Palette, group: 'Automate' },
  { title: 'WhatsApp', href: '/whatsapp', icon: MessageCircle, group: 'Automate' },
  { title: 'Settings', href: '/settings', icon: Settings, group: 'Admin' },
] as const;

const groups = Array.from(new Set(navItems.map((i) => i.group)));

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="space-y-6 px-3 py-5">
      {groups.map((group) => (
        <div key={group} className="space-y-1">
          <p className="eyebrow px-3 pb-1">{group}</p>
          {navItems
            .filter((i) => i.group === group)
            .map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                    active
                      ? 'bg-secondary text-secondary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <item.icon className={cn('h-4 w-4', active && 'text-primary')} aria-hidden />
                  <span>{item.title}</span>
                </Link>
              );
            })}
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  return (
    <>
      {/* Desktop: static sidebar */}
      <aside className="hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r bg-card md:flex print:hidden">
        <div className="flex h-16 items-center border-b px-6">
          <Logo />
        </div>
        <NavLinks />
      </aside>

      {/* Mobile: shadcn Sheet */}
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
        <SheetContent side="left" className="w-64 p-0 md:hidden">
          <SheetHeader className="border-b p-5 text-left">
            <SheetTitle>
              <Logo />
            </SheetTitle>
            <SheetDescription className="sr-only">Main navigation</SheetDescription>
          </SheetHeader>
          <NavLinks onNavigate={onClose} />
        </SheetContent>
      </Sheet>
    </>
  );
}
