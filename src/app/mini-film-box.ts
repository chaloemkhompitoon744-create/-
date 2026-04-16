import { ChangeDetectionStrategy, Component, input, output, OnInit, OnDestroy, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

interface MediaItem {
  type: 'image' | 'video';
  url: string;
  title: string;
  memoryDetails: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-mini-film-box',
  imports: [MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 bg-bg flex flex-col items-center justify-center overflow-hidden font-sans">
      
      <!-- Close Button -->
      <button 
        (click)="closeBox.emit()"
        class="absolute top-6 right-6 z-50 text-text-dim hover:text-accent-cyan transition-colors bg-terminal/80 border border-accent-cyan/30 rounded p-2 backdrop-blur-sm"
      >
        <mat-icon>close</mat-icon>
      </button>

      <!-- 21:9 Cinematic Container -->
      <div class="relative w-full max-w-[100vw] aspect-[21/9] bg-black overflow-hidden shadow-[inset_0_0_50px_rgba(0,242,255,0.1)] border-y border-accent-cyan">
        
        <!-- Media Element -->
        <div class="absolute inset-0 w-full h-full">
          @if (media().type === 'image') {
            <img 
              [src]="media().url" 
              alt="Mini Film" 
              class="w-full h-full object-cover animate-ken-burns filter-old-film"
              referrerpolicy="no-referrer"
            />
          } @else {
            <video 
              [src]="media().url" 
              class="w-full h-full object-cover filter-old-film"
              loop muted autoplay playsinline
            ></video>
          }
        </div>

        <!-- Film Grain Overlay -->
        <div class="absolute inset-0 pointer-events-none opacity-30 mix-blend-overlay bg-noise"></div>
        
        <!-- Vignette Overlay -->
        <div class="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.8)_100%)]"></div>
        
        <!-- Letterbox (Top & Bottom Black Bars - technically handled by aspect ratio, but we can add subtle gradients for depth) -->
        <div class="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/80 to-transparent pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/90 via-black/60 to-transparent pointer-events-none flex flex-col justify-end pb-8 items-center text-center">
          
          <!-- Subtitles -->
          <div class="max-w-3xl px-8">
            <p class="text-text-primary text-[20px] md:text-[24px] tracking-wide drop-shadow-[0_0_10px_rgba(0,0,0,1)] font-sans">
              "{{ currentSubtitle() }}"
            </p>
          </div>
          
        </div>
      </div>

      <!-- Director Credits (Appears at the very end or stays subtle at bottom) -->
      <div class="absolute bottom-6 left-0 right-0 text-center pointer-events-none opacity-70">
        <p class="text-text-dim text-[10px] tracking-[0.3em] font-mono uppercase">
          A GHOST NETWORK SHORT • DIR. AI STUDIO • {{ media().title }}
        </p>
      </div>

    </div>
  `,
  styles: [`
    .filter-old-film {
      filter: contrast(1.3) saturate(0.6) sepia(0.3) brightness(0.9);
    }
    
    .bg-noise {
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
    }

    @keyframes ken-burns {
      0% {
        transform: scale(1) translate(0, 0);
      }
      50% {
        transform: scale(1.1) translate(-1%, -1%);
      }
      100% {
        transform: scale(1) translate(0, 0);
      }
    }

    .animate-ken-burns {
      animation: ken-burns 20s ease-in-out infinite alternate;
    }
  `]
})
export class MiniFilmBox implements OnInit, OnDestroy {
  media = input.required<MediaItem>();
  closeBox = output<void>();

  subtitles = [
    "ทุกความทรงจำเริ่มจากความว่างเปล่า...",
    "และสิ้นสุดลงที่ข้อมูลที่ถูกลืม",
    "ฉันยังอยู่ที่นี่... ในบรรทัดที่ 404",
    "Data found, but soul missing."
  ];
  
  currentSubtitleIndex = signal(0);
  currentSubtitle = signal(this.subtitles[0]);
  
  private subtitleInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit() {
    // Rotate subtitles every 4 seconds
    this.subtitleInterval = setInterval(() => {
      const nextIndex = (this.currentSubtitleIndex() + 1) % this.subtitles.length;
      this.currentSubtitleIndex.set(nextIndex);
      this.currentSubtitle.set(this.subtitles[nextIndex]);
    }, 4000);
  }

  ngOnDestroy() {
    if (this.subtitleInterval) {
      clearInterval(this.subtitleInterval);
    }
  }
}
