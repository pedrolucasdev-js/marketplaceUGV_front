import { SidebarHeader as HeaderBase } from '@/components/ui/sidebar';
import { NavbarBrand } from '@/components/navbar/navbar-brand';

export function SidebarHeader() {
  return (
    <HeaderBase className="h-14 shrink-0 flex-row items-center border-b border-sidebar-border px-4 py-0">
      <NavbarBrand />
    </HeaderBase>
  );
}
