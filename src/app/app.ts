import { Component, signal } from '@angular/core';
import { Navbar } from "./components/navbar/navbar";
import { About } from "./components/about/about";
import { Landing } from "./components/landing/landing";
import { TechStack } from "./components/tech-stack/tech-stack";
import { Work } from "./components/work/work";
import { Contact } from "./components/contact/contact";
import { WhatIDo } from "./components/what-i-do/what-i-do";
import { Career } from "./components/career/career";
import { SocialIcon } from "./components/social-icon/social-icon";
import { Cursor } from "./components/cursor/cursor";

@Component({
  selector: 'app-root',
  imports: [Navbar, About, Landing, TechStack, Work, Contact, WhatIDo, Career, SocialIcon, Cursor],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('angular-portfolio');
}
