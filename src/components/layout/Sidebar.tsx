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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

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

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-2 p-4">
      {navItems.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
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
  );
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  return (
    <>
      {/* Desktop: static sidebar */}
      <aside className="hidden h-screen w-64 border-r bg-background md:block">
        <NavLinks />
      </aside>

      {/* Mobile: shadcn Sheet */}
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
        <SheetContent side="left" className="w-64 p-0 md:hidden">
          <SheetHeader className="border-b p-4">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <Activity className="h-5 w-5" /> Menu
            </SheetTitle>
            <SheetDescription className="sr-only">Main navigation</SheetDescription>
          </SheetHeader>
          <NavLinks onNavigate={onClose} />
        </SheetContent>
      </Sheet>
    </>
  );
}
