import { Component } from '@angular/core';

@Component({
  selector: 'app-tech-stack',
  imports: [],
  templateUrl: './tech-stack.html',
  styleUrl: './tech-stack.css',
})
export class TechStack {
  technologies = [
    { name: 'React', image: 'assets/images/react2.webp' },
    { name: 'Next.js', image: 'assets/images/next2.webp' },
    { name: 'Node.js', image: 'assets/images/node2.webp' },
    { name: 'Express', image: 'assets/images/express.webp' },
    { name: 'MongoDB', image: 'assets/images/mongo.webp' },
    { name: 'MySQL', image: 'assets/images/mysql.webp' },
    { name: 'TypeScript', image: 'assets/images/typescript.webp' },
    { name: 'JavaScript', image: 'assets/images/javascript.webp' },
  ];
}
