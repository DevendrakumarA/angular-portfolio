import { AfterViewInit, Component, OnDestroy } from '@angular/core';

@Component({
  selector: 'app-social-icon',
  imports: [],
  templateUrl: './social-icon.html',
  styleUrl: './social-icon.css',
})
export class SocialIcon implements AfterViewInit, OnDestroy {
  private animationFrameIds: number[] = [];
  private removeListeners: Array<() => void> = [];

  ngAfterViewInit(): void {
    const social = document.getElementById('social');
    if (!social) {
      return;
    }

    social.querySelectorAll('span').forEach((item) => {
      const elem = item as HTMLElement;
      const link = elem.querySelector('a') as HTMLElement | null;
      if (!link) {
        return;
      }

      const rect = elem.getBoundingClientRect();
      let mouseX = rect.width / 2;
      let mouseY = rect.height / 2;
      let currentX = 0;
      let currentY = 0;

      const updatePosition = () => {
        currentX += (mouseX - currentX) * 0.1;
        currentY += (mouseY - currentY) * 0.1;
        link.style.setProperty('--siLeft', `${currentX}px`);
        link.style.setProperty('--siTop', `${currentY}px`);
        this.animationFrameIds.push(requestAnimationFrame(updatePosition));
      };

      const onMouseMove = (event: MouseEvent) => {
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        if (x < 40 && x > 10 && y < 40 && y > 5) {
          mouseX = x;
          mouseY = y;
        } else {
          mouseX = rect.width / 2;
          mouseY = rect.height / 2;
        }
      };

      document.addEventListener('mousemove', onMouseMove);
      this.removeListeners.push(() => document.removeEventListener('mousemove', onMouseMove));
      updatePosition();
    });
  }

  ngOnDestroy(): void {
    this.removeListeners.forEach((removeListener) => removeListener());
    this.animationFrameIds.forEach((id) => cancelAnimationFrame(id));
  }
}
