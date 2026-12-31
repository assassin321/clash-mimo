import Apps from '~icons/material-symbols/apps'
import DashboardRounded from '~icons/material-symbols/dashboard-rounded'
import DesignServicesRounded from '~icons/material-symbols/design-services-rounded'
import GridViewOutlineRounded from '~icons/material-symbols/grid-view-outline-rounded'
import Public from '~icons/material-symbols/public'
import SchemaRounded from '~icons/material-symbols/schema-rounded'
import SettingsEthernetRounded from '~icons/material-symbols/settings-ethernet-rounded'
import SettingsRounded from '~icons/material-symbols/settings-rounded'
import TerminalRounded from '~icons/material-symbols/terminal-rounded'
import { ReactElement, useMemo, type ReactNode } from 'react'
import {
  NavigationSidebar,
  NavigationSidebarContent,
  NavigationSidebarItem,
  NavigationSidebarToggle,
} from '@nyanpasu/ui/navigation-sidebar'
import { ScrollArea } from '@nyanpasu/ui/scroll-area'
import { SidebarProvider } from '@nyanpasu/ui/slider-sidebar'
import { m } from '@/paraglide/messages'
import type { FileRoutesByTo } from '@/route-tree.gen'
import { useClashProxies } from '@nyanpasu/query'
import {
  Link,
  useMatchRoute,
  type LinkComponentProps,
  type RegisteredRouter,
} from '@tanstack/react-router'

function NavbarButton<
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = '',
>({
  section,
  icon,
  children,
  ...props
}: LinkComponentProps<'a', RegisteredRouter, TFrom, TTo, TMaskFrom, TMaskTo> & {
  // Keeps the button active on every subpage of this route, not only the
  // subpage the link opens.
  section?: keyof FileRoutesByTo
  icon: ReactNode
  children: ReactNode
}) {
  const matchRoute = useMatchRoute()

  const linkProps = props as LinkComponentProps<
    'a',
    RegisteredRouter,
    TFrom,
    TTo,
    TMaskFrom,
    TMaskTo
  >

  const isActive = !!matchRoute(
    section ? { to: section, fuzzy: true } : { ...linkProps, fuzzy: true },
  )

  return (
    <NavigationSidebarItem
      active={isActive}
      collapsedVariant="label"
      icon={icon}
      renderLink={(content) => <Link {...linkProps}>{content}</Link>}
    >
      {children}
    </NavigationSidebarItem>
  )
}

// The proxies query changes with every delay result, so it is read here
// rather than in the navbar: only this button renders on such a change, and
// the memoized element skips even that unless the first group changes.
// The explicit return type keeps the route tree, which imports this module,
// from depending on the inferred type of the memoized element.
const ProxiesNavbarButton = (): ReactElement => {
  const {
    proxies: { data: proxies },
  } = useClashProxies()

  const fristGroup = proxies?.groups[0]?.name

  return useMemo(
    () =>
      fristGroup ? (
        <NavbarButton
          to="/main/proxies/group/$name"
          params={{ name: fristGroup }}
          section="/main/proxies"
          icon={<Public />}
        >
          {m.navbar_label_proxies()}
        </NavbarButton>
      ) : (
        <NavbarButton to="/main/proxies" icon={<Public />}>
          {m.navbar_label_proxies()}
        </NavbarButton>
      ),
    [fristGroup],
  )
}

export const DefaultNavbar = () => {
  return (
    <SidebarProvider defaultOpen={false}>
      <NavigationSidebar
        className="relative! inset-auto!"
        width={{ open: 138, closed: 86 }}
      >
        <ScrollArea type="hover" className="min-h-0 w-full flex-1">
          <NavigationSidebarContent className="pb-16">
            <NavbarButton to="/main/dashboard" icon={<DashboardRounded />}>
              {m.navbar_label_dashboard()}
            </NavbarButton>

            <ProxiesNavbarButton />

            <NavbarButton
              to="/main/profiles/$type"
              params={{ type: 'profile' }}
              section="/main/profiles"
              icon={<GridViewOutlineRounded />}
            >
              {m.navbar_label_profiles()}
            </NavbarButton>

            <NavbarButton
              to="/main/connections"
              icon={<SettingsEthernetRounded />}
            >
              {m.navbar_label_connections()}
            </NavbarButton>

            <NavbarButton to="/main/topology" icon={<SchemaRounded />}>
              {m.topology_title()}
            </NavbarButton>

            <NavbarButton to="/main/rules" icon={<DesignServicesRounded />}>
              {m.navbar_label_rules()}
            </NavbarButton>

            <NavbarButton to="/main/logs" icon={<TerminalRounded />}>
              {m.navbar_label_logs()}
            </NavbarButton>

            <NavbarButton to="/main/providers" icon={<Apps />}>
              {m.navbar_label_providers()}
            </NavbarButton>

            <NavbarButton
              to="/main/settings/system/proxy"
              section="/main/settings"
              icon={<SettingsRounded />}
            >
              {m.navbar_label_settings()}
            </NavbarButton>
          </NavigationSidebarContent>
        </ScrollArea>

        <NavigationSidebarToggle aria-label={m.navigation_sidebar_collapse()}>
          {m.navigation_sidebar_collapse()}
        </NavigationSidebarToggle>
      </NavigationSidebar>
    </SidebarProvider>
  )
}