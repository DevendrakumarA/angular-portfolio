import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';

@Component({
  selector: 'app-cursor',
  imports: [],
  templateUrl: './cursor.html',
  styleUrl: './cursor.css',
})
export class Cursor implements AfterViewInit, OnDestroy {
  @ViewChild('cursor') private cursorRef!: ElementRef<HTMLDivElement>;

  private frameId = 0;
  private removeListeners: Array<() => void> = [];

  ngAfterViewInit(): void {
    const cursor = this.cursorRef.nativeElement;
    let hover = false;
    const mousePos = { x: 0, y: 0 };
    const cursorPos = { x: 0, y: 0 };

    const onMouseMove = (event: MouseEvent) => {
      mousePos.x = event.clientX;
      mousePos.y = event.clientY;
    };
    document.addEventListener('mousemove', onMouseMove);
    this.removeListeners.push(() => document.removeEventListener('mousemove', onMouseMove));

    const loop = () => {
      if (!hover) {
        const delay = 6;
        cursorPos.x += (mousePos.x - cursorPos.x) / delay;
        cursorPos.y += (mousePos.y - cursorPos.y) / delay;
        cursor.style.transform = `translate(${cursorPos.x}px, ${cursorPos.y}px)`;
      }

      this.frameId = requestAnimationFrame(loop);
    };
    loop();

    requestAnimationFrame(() => this.bindCursorTargets(cursor, (value) => (hover = value)));
  }

  ngOnDestroy(): void {
    this.removeListeners.forEach((removeListener) => removeListener());
    cancelAnimationFrame(this.frameId);
  }

  private bindCursorTargets(
    cursor: HTMLDivElement,
    setHover: (value: boolean) => void,
  ): void {
    document.querySelectorAll('[data-cursor]').forEach((item) => {
      const element = item as HTMLElement;
      const onMouseOver = (event: Event) => {
        const target = event.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();

        if (element.dataset['cursor'] === 'icons') {
          cursor.classList.add('cursor-icons');
          cursor.style.transform = `translate(${rect.left}px, ${rect.top}px)`;
          cursor.style.setProperty('--cursorH', `${rect.height}px`);
          setHover(true);
        }

        if (element.dataset['cursor'] === 'disable') {
          cursor.classList.add('cursor-disable');
        }
      };

      const onMouseOut = () => {
        cursor.classList.remove('cursor-disable', 'cursor-icons');
        setHover(false);
      };

      element.addEventListener('mouseover', onMouseOver);
      element.addEventListener('mouseout', onMouseOut);
      this.removeListeners.push(() => {
        element.removeEventListener('mouseover', onMouseOver);
        element.removeEventListener('mouseout', onMouseOut);
      });
    });
  }
}
