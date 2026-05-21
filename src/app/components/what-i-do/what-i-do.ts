import { AfterViewInit, Component, ElementRef, QueryList, ViewChildren } from '@angular/core';

@Component({
  selector: 'app-what-i-do',
  imports: [],
  templateUrl: './what-i-do.html',
  styleUrl: './what-i-do.css',
})
export class WhatIDo {
  @ViewChildren('whatContent') private contentCards!: QueryList<ElementRef<HTMLDivElement>>;

  ngAfterViewInit(): void {
    if (!this.isTouchDevice()) {
      return;
    }

    this.contentCards.forEach((card) => {
      card.nativeElement.classList.remove('what-noTouch');
    });
  }

  handleClick(container: HTMLDivElement): void {
    if (!this.isTouchDevice()) {
      return;
    }

    container.classList.toggle('what-content-active');
    container.classList.remove('what-sibling');

    const siblings = Array.from(container.parentElement?.children ?? []);
    siblings.forEach((sibling) => {
      if (sibling !== container) {
        sibling.classList.remove('what-content-active');
        sibling.classList.toggle('what-sibling');
      }
    });
  }

  private isTouchDevice(): boolean {
    return window.matchMedia('(pointer: coarse)').matches;
  }
}
