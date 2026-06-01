import { Component } from '@angular/core';
import { Header } from "../../../shared/components/header/header";
import { FooterNav } from "../../../shared/components/footer-nav/footer-nav";
import { RouterOutlet } from '@angular/router';
import { Sidebar } from "../../../shared/components/sidebar/sidebar";

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, Header, FooterNav, Sidebar],
  template: `
    <app-header />
    <app-sidebar />
    <div class="pt-5 bg-surface app-depth-bg lg:ml-64">
      <router-outlet />
    </div>
    <app-footer-nav class="sm:hidden"/>
  `
})
export class MainLayout {}