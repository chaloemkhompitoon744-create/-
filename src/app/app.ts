import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GhostChannel } from './ghost-channel';
import { VideoGenerator } from './video-generator';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [MatIconModule, GhostChannel, VideoGenerator],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  activeTab = signal<'ghost-channel' | 'video-generator'>('ghost-channel');
}

