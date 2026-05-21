import { AfterViewInit, Component, OnDestroy } from '@angular/core';

@Component({
  selector: 'app-navbar',
  imports: [],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements AfterViewInit, OnDestroy {
  private removeListeners: Array<() => void> = [];

  ngAfterViewInit(): void {
    document.querySelectorAll('.header ul a').forEach((link) => {
      const element = link as HTMLAnchorElement;
      const onClick = (event: Event) => {
        const section = element.getAttribute('data-href');
        if (!section) {
          return;
        }

        const target = document.querySelector(section);
        if (!target) {
          return;
        }

        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };

      element.addEventListener('click', onClick);
      this.removeListeners.push(() => element.removeEventListener('click', onClick));
    });
  }

  ngOnDestroy(): void {
    this.removeListeners.forEach((removeListener) => removeListener());
  }
}
