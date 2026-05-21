import { Component } from '@angular/core';

type Project = {
  title: string;
  category: string;
  tools: string;
  image: string;
};

@Component({
  selector: 'app-work',
  imports: [],
  templateUrl: './work.html',
  styleUrl: './work.css',
})
export class Work {
  projects: Project[] = [
    {
      title: 'Solid Starters',
      category: 'Low-Code Platform',
      tools: 'Angular, Next.js, NestJS, MongoDB',
      image: 'assets/images/Solidx.png',
    },
    {
      title: 'Radix',
      category: 'E-Commerce',
      tools: 'Angular, Next.js, NestJS, CMS',
      image: 'assets/images/radix.png',
    },
    {
      title: 'Bond Cancellation',
      category: 'Import-Export Automation',
      tools: 'Angular, Next.js, NestJS, Workflows',
      image: 'assets/images/bond.png',
    },
    {
      title: 'Sapphire',
      category: 'CRM Platform',
      tools: 'AngularJS, NestJS, PostgreSQL',
      image: 'assets/images/sapphire.png',
    },
    {
      title: 'Mpro',
      category: 'Insurance Platform',
      tools: 'React.js, Node.js, Microservices',
      image: 'assets/images/Maxlife.png',
    },
  ];

  currentIndex = 0;
  private isAnimating = false;

  goToSlide(index: number): void {
    if (this.isAnimating) {
      return;
    }

    this.isAnimating = true;
    this.currentIndex = index;
    window.setTimeout(() => {
      this.isAnimating = false;
    }, 500);
  }

  goToPrev(): void {
    const newIndex = this.currentIndex === 0 ? this.projects.length - 1 : this.currentIndex - 1;
    this.goToSlide(newIndex);
  }

  goToNext(): void {
    const newIndex = this.currentIndex === this.projects.length - 1 ? 0 : this.currentIndex + 1;
    this.goToSlide(newIndex);
  }
}
