'use client';

import { UserButton, useUser } from '@clerk/nextjs';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const { user } = useUser();

  return (
    <nav className="border-b bg-white">
      <div className="flex h-16 items-center px-4 md:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden mr-2"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" />
        </Button>

        <div className="flex items-center space-x-2">
          <div className="text-2xl font-bold text-primary">OmniAds</div>
          <div className="hidden md:block text-xs text-muted-foreground">
            AI-Powered Advertising Intelligence
          </div>
        </div>

        <div className="ml-auto flex items-center space-x-4">
          <div className="hidden md:block text-sm text-muted-foreground">
            {user?.primaryEmailAddress?.emailAddress}
          </div>
          <UserButton />
        </div>
      </div>
    </nav>
  );
}
