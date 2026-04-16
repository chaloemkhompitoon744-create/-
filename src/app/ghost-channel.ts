import { ChangeDetectionStrategy, Component, signal, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MiniFilmBox } from './mini-film-box';

interface MediaItem {
  type: 'image' | 'video';
  url: string;
  title: string;
  memoryDetails: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ghost-channel',
  imports: [MatIconModule, MiniFilmBox],
  template: `
    <div class="h-full w-full flex flex-col relative z-10">
      @if (isMiniFilmActive()) {
        <app-mini-film-box 
          [media]="currentMedia()" 
          (closeBox)="isMiniFilmActive.set(false)" 
        />
      } @else {
        <div class="w-full h-full bg-terminal rounded-none overflow-hidden shadow-[inset_0_0_50px_rgba(0,242,255,0.1)] border border-accent-cyan flex flex-col">
          <!-- Media Display -->
          <div class="relative flex-1 bg-black flex items-center justify-center overflow-hidden group">
            @for (item of [currentMedia()]; track item.url) {
              <div class="absolute inset-0 w-full h-full animate-fade-in">
                @if (item.type === 'image') {
                  <img 
                    [src]="item.url" 
                    alt="Media" 
                    class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-700"
                    referrerpolicy="no-referrer"
                  />
                } @else {
                  <video 
                    [src]="item.url" 
                    class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-700"
                    loop muted autoplay playsinline
                  ></video>
                }
              </div>
            }
            
            <div class="absolute top-5 left-5 font-mono text-[11px] text-accent-cyan bg-black/50 p-1.5">
              REC [00:42:15:09]<br>
              ISO 800 | 24FPS<br>
              THAI_HORROR_ARCHIVE
            </div>

            <!-- Overlay Info -->
            <div class="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
              <h2 class="text-[18px] font-bold text-accent-cyan tracking-wide mb-2.5">{{ currentMedia().title }}</h2>
              <p class="text-[#999] text-[12px] mt-1 font-mono leading-[1.5]">{{ currentMedia().memoryDetails }}</p>
            </div>
          </div>

          <!-- Controls -->
          <div class="h-[60px] shrink-0 bg-[#141414]/90 border-t border-[#666]/30 flex items-center justify-between px-5">
            <div class="flex gap-2">
              <button 
                (click)="openGhostMv.emit()"
                class="flex items-center gap-2 px-4 py-2 rounded text-[13px] font-mono text-[#888] hover:bg-white/5 transition-all hover:text-accent-cyan active:scale-95"
              >
                <mat-icon class="transition-transform duration-300 group-hover:rotate-12">music_video</mat-icon>
                <span>Ghost MV</span>
              </button>
              
              <button 
                (click)="isMiniFilmActive.set(true)"
                class="flex items-center gap-2 px-4 py-2 rounded bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/30 transition-all shadow-[0_0_10px_rgba(0,242,255,0.2)] hover:bg-accent-cyan/20 hover:shadow-[0_0_20px_rgba(0,242,255,0.4)] active:scale-95 font-mono text-[13px]"
              >
                <mat-icon class="transition-transform duration-300 group-hover:scale-110">movie_creation</mat-icon>
                <span>Mini Film</span>
              </button>
            </div>

            <!-- Media Selector -->
            <div class="flex gap-2 items-center">
              <button 
                (click)="setMedia(0)"
                class="px-3 py-1.5 rounded text-[11px] font-mono transition-all border border-transparent active:scale-90"
                [class.bg-accent-cyan/10]="currentMediaIndex() === 0"
                [class.text-accent-cyan]="currentMediaIndex() === 0"
                [class.border-accent-cyan]="currentMediaIndex() === 0"
                [class.text-[#888]]="currentMediaIndex() !== 0"
                [class.hover:bg-white/5]="currentMediaIndex() !== 0"
              >
                IMG_01
              </button>
              <button 
                (click)="setMedia(1)"
                class="px-3 py-1.5 rounded text-[11px] font-mono transition-all border border-transparent active:scale-90"
                [class.bg-accent-cyan/10]="currentMediaIndex() === 1"
                [class.text-accent-cyan]="currentMediaIndex() === 1"
                [class.border-accent-cyan]="currentMediaIndex() === 1"
                [class.text-[#888]]="currentMediaIndex() !== 1"
                [class.hover:bg-white/5]="currentMediaIndex() !== 1"
              >
                VID_02
              </button>
              <div class="w-[1px] h-4 bg-[#666]/50 mx-1"></div>
              <button 
                (click)="fileInput.click()"
                class="px-3 py-1.5 rounded text-[11px] font-mono transition-all border border-accent-cyan text-accent-cyan hover:bg-accent-cyan/10 active:scale-90 flex items-center gap-1"
              >
                <mat-icon class="text-[14px] w-[14px] h-[14px]">upload</mat-icon>
                UPLOAD
              </button>
              <input type="file" #fileInput class="hidden" accept="image/*,video/*" (change)="onFileUpload($event)">
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class GhostChannel {
  isMiniFilmActive = signal(false);
  openGhostMv = output<void>();
  
  mediaList: MediaItem[] = [
    {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1518066000714-58c45f1a2c08?q=80&w=2000&auto=format&fit=crop',
      title: 'The Forgotten Login',
      memoryDetails: 'Memory ID: #001-LOST-DATA • Last accessed: 10 years ago'
    },
    {
      type: 'video',
      url: 'https://videos.pexels.com/video-files/3129957/3129957-uhd_2560_1440_25fps.mp4',
      title: 'Static Memories',
      memoryDetails: 'Memory ID: #042-STATIC-VOID • Corrupted fragments detected'
    }
  ];

  currentMediaIndex = signal(0);
  currentMedia = signal<MediaItem>(this.mediaList[0]);

  setMedia(index: number) {
    this.currentMediaIndex.set(index);
    this.currentMedia.set(this.mediaList[index]);
  }

  onFileUpload(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const url = URL.createObjectURL(file);
      const newItem: MediaItem = {
        type,
        url,
        title: file.name.toUpperCase(),
        memoryDetails: `Memory ID: #USR-${Math.floor(Math.random() * 10000)} • Uploaded locally`
      };
      this.mediaList.push(newItem);
      this.setMedia(this.mediaList.length - 1);
    }
  }
}
