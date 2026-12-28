import { Link, usePage } from '@inertiajs/react';
import {
    CalendarCheck,
    Megaphone,
    MonitorSmartphone,
    QrCode,
    ScanLine,
    ScrollText,
    ShieldCheck,
    UserCog,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard, home } from '@/routes';
import { index as allowedIps } from '@/routes/allowed-ips';
import { index as attendance } from '@/routes/attendance';
import { index as devices } from '@/routes/devices';
import { index as employees } from '@/routes/employees';
import { index as logs } from '@/routes/logs';
import { index as posts } from '@/routes/posts';
import { index as qrCodes } from '@/routes/qr-codes';
import { index as users } from '@/routes/users';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { can } = usePage().props.auth;

    const groups: { label: string; items: NavItem[] }[] = [
        {
            label: 'Records',
            items: [
                ...(can.attendance
                    ? [
                          {
                              title: 'Attendance',
                              href: attendance(),
                              icon: CalendarCheck,
                          },
                      ]
                    : []),
                { title: 'Employees', href: employees(), icon: Users },
            ],
        },
        ...(can.posts
            ? [
                  {
                      label: 'Kiosk page',
                      items: [
                          { title: 'Posts', href: posts(), icon: Megaphone },
                      ],
                  },
              ]
            : []),
        ...(can.devices
            ? [
                  {
                      label: 'IDs and devices',
                      items: [
                          { title: 'QR codes', href: qrCodes(), icon: QrCode },
                          {
                              title: 'Devices',
                              href: devices(),
                              icon: MonitorSmartphone,
                          },
                      ],
                  },
              ]
            : []),
        ...(can.admin
            ? [
                  {
                      label: 'Administration',
                      items: [
                          { title: 'Users', href: users(), icon: UserCog },
                          {
                              title: 'Allowed IPs',
                              href: allowedIps(),
                              icon: ShieldCheck,
                          },
                          { title: 'Logs', href: logs(), icon: ScrollText },
                      ],
                  },
              ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="border-b-4 border-gold bg-seal-red p-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            className="hover:bg-white/15 active:bg-white/15"
                        >
                            <Link href={dashboard()}>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {groups.map((group) => (
                    <NavMain key={group.label} {...group} />
                ))}
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border p-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip={{ children: 'Open kiosk' }}
                            className="h-10"
                        >
                            <Link href={home()}>
                                <ScanLine />
                                <span>Open kiosk</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
