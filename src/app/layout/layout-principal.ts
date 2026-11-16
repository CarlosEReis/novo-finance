import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ChartBar } from '@primeicons/angular/chart-bar';
import { List } from '@primeicons/angular/list';
import { Wallet } from '@primeicons/angular/wallet';
import {
  Sidebar,
  SidebarAside,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarLayout,
  SidebarMain,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarPanel,
  SidebarSpacer,
} from 'primeng/sidebar';
import { Cabecalho } from './cabecalho';

@Component({
  selector: 'app-layout-principal',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Cabecalho,
    Wallet,
    List,
    ChartBar,
    SidebarLayout,
    Sidebar,
    SidebarSpacer,
    SidebarAside,
    SidebarPanel,
    SidebarHeader,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarMain,
  ],
  templateUrl: './layout-principal.html',
  host: { class: 'block h-dvh' },
})
export class LayoutPrincipal {}
