import { Component } from '@angular/core';
import { Character } from '../character/character';

@Component({
  selector: 'app-landing',
  imports: [Character],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {

}
