import { ChangeDetectionStrategy, Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { GoogleGenAI } from '@google/genai';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-video-generator',
  imports: [MatIconModule, CommonModule],
  template: `
    <div class="h-full w-full flex flex-col relative z-10 overflow-hidden">
      <div class="w-full h-full bg-terminal rounded-none shadow-[inset_0_0_50px_rgba(0,242,255,0.1)] border border-accent-cyan flex flex-col overflow-hidden">
        <!-- Header -->
        <div class="shrink-0 border-b border-accent-cyan/30 p-4 bg-black/40 flex items-center justify-between">
          <h2 class="text-xl font-bold text-accent-cyan font-mono flex items-center gap-2">
            <mat-icon>music_video</mat-icon>
            GHOST_MV_GENERATOR_V.1.0
          </h2>
          <div class="flex gap-4 font-mono text-[10px] text-accent-amber">
            <span>STATUS: {{ isGenerating() ? 'PROCESSING' : 'READY' }}</span>
            <span>MODEL: VEO-3.1-FAST</span>
          </div>
        </div>

        <div class="flex-1 flex overflow-hidden">
          <!-- Left Menu (Controls) -->
          <div class="w-[300px] border-r border-accent-cyan/30 bg-black/20 p-5 flex flex-col gap-6 overflow-y-auto">
            @if (!hasApiKey()) {
              <div class="text-center py-6 border border-accent-cyan/30 bg-black/50">
                <p class="text-[11px] text-text-primary mb-4 font-mono">API_KEY_REQUIRED</p>
                <button (click)="selectApiKey()" class="w-full py-2 bg-accent-cyan/10 text-accent-cyan border border-accent-cyan hover:bg-accent-cyan/20 transition-colors font-mono text-[11px]">
                  SELECT_KEY
                </button>
              </div>
            } @else {
              <!-- Section 1: Content Input -->
              <div class="border border-accent-cyan/20 bg-black/40 overflow-hidden">
                <button 
                  (click)="toggleSection('input')"
                  class="w-full px-4 py-2 flex items-center justify-between bg-accent-cyan/5 hover:bg-accent-cyan/10 transition-colors border-b border-accent-cyan/20"
                >
                  <span class="text-[10px] font-mono text-accent-cyan tracking-widest uppercase">01_CONTENT_INPUT</span>
                  <mat-icon class="text-[16px] w-[16px] h-[16px] text-accent-cyan transition-transform" [class.rotate-180]="activeSection() === 'input'">expand_more</mat-icon>
                </button>
                
                <div class="p-4 flex flex-col gap-4 transition-all duration-300" [class.hidden]="activeSection() !== 'input'">
                  <!-- Step 1: Upload -->
                  <div>
                    <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">SOURCE_IMAGE</span>
                    <div 
                      class="border border-dashed p-4 text-center relative transition-colors cursor-pointer" 
                      [class]="isDragging() ? 'border-accent-cyan bg-accent-cyan/10' : 'border-accent-cyan/30 bg-black/30 hover:bg-white/5'"
                      (click)="fileInput.click()"
                      (dragover)="onDragOver($event)"
                      (dragleave)="onDragLeave($event)"
                      (drop)="onDrop($event)"
                      tabindex="0"
                      (keydown.enter)="fileInput.click()"
                      (keydown.space)="fileInput.click()"
                    >
                      <input type="file" #fileInput class="hidden" accept="image/*" (change)="onFileSelected($event)">
                      @if (selectedImage()) {
                        <img [src]="selectedImage()" alt="Source image for video generation" class="max-h-24 mx-auto object-contain mb-2" />
                        <p class="text-[9px] text-accent-cyan font-mono">CHANGE_IMAGE</p>
                      } @else {
                        <mat-icon class="text-accent-cyan text-xl mb-1">add_a_photo</mat-icon>
                        <p class="text-[9px] text-text-dim font-mono">UPLOAD_OR_DRAG</p>
                      }
                    </div>
                  </div>

                  <!-- Step 2: Prompt -->
                  <div>
                    <div class="flex items-center justify-between mb-2">
                      <span class="block text-accent-cyan font-mono text-[9px] uppercase tracking-widest opacity-50">NARRATIVE_PROMPT</span>
                      <div class="flex gap-2">
                        <button 
                          (click)="suggestPrompts()" 
                          [disabled]="isSuggesting() || !selectedImageBase64()"
                          class="flex items-center gap-1 text-[9px] font-mono text-accent-cyan hover:text-white transition-colors disabled:opacity-30"
                          title="Suggest concepts based on image"
                        >
                          <mat-icon class="text-[12px] w-[12px] h-[12px] {{ isSuggesting() ? 'animate-spin' : '' }}">lightbulb</mat-icon>
                          <span>{{ isSuggesting() ? 'SUGGESTING...' : 'AI_SUGGEST' }}</span>
                        </button>
                        <button 
                          (click)="enhancePrompt()" 
                          [disabled]="isEnhancing() || !prompt()"
                          class="flex items-center gap-1 text-[9px] font-mono text-accent-amber hover:text-white transition-colors disabled:opacity-30"
                          title="Enhance with Gemini AI"
                        >
                          <mat-icon class="text-[12px] w-[12px] h-[12px] {{ isEnhancing() ? 'animate-spin' : '' }}">auto_awesome</mat-icon>
                          <span>{{ isEnhancing() ? 'ENHANCING...' : 'AI_ENHANCE' }}</span>
                        </button>
                      </div>
                    </div>
                    <textarea 
                      [value]="prompt()"
                      (input)="updatePrompt($event)"
                      class="w-full bg-black border border-accent-cyan/30 text-text-primary p-2 font-mono text-[10px] focus:outline-none focus:border-accent-cyan shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]"
                      rows="3"
                      placeholder="DESCRIBE_THE_GHOST_MV..."
                      aria-label="Narrative prompt"
                    ></textarea>

                    @if (suggestedPrompts().length > 0) {
                      <div class="mt-2 flex flex-col gap-1">
                        <span class="text-[8px] font-mono text-accent-cyan/50 uppercase tracking-widest">SUGGESTED_CONCEPTS:</span>
                        <div class="flex flex-wrap gap-1">
                          @for (suggestion of suggestedPrompts(); track suggestion) {
                            <button 
                              (click)="prompt.set(suggestion); suggestedPrompts.set([])"
                              class="text-[9px] font-mono px-2 py-1 bg-accent-cyan/10 border border-accent-cyan/20 text-accent-cyan hover:bg-accent-cyan/30 transition-all text-left truncate max-w-full"
                            >
                              {{ suggestion }}
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </div>

              <!-- Section 2: Format Settings -->
              <div class="border border-accent-cyan/20 bg-black/40 overflow-hidden">
                <button 
                  (click)="toggleSection('format')"
                  class="w-full px-4 py-2 flex items-center justify-between bg-accent-cyan/5 hover:bg-accent-cyan/10 transition-colors border-b border-accent-cyan/20"
                >
                  <span class="text-[10px] font-mono text-accent-cyan tracking-widest uppercase">02_FORMAT_SETTINGS</span>
                  <mat-icon class="text-[16px] w-[16px] h-[16px] text-accent-cyan transition-transform" [class.rotate-180]="activeSection() === 'format'">expand_more</mat-icon>
                </button>

                <div class="p-4 flex flex-col gap-4 transition-all duration-300" [class.hidden]="activeSection() !== 'format'">
                  <!-- Step 3: Aspect Ratio -->
                  <div>
                    <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">ASPECT_RATIO</span>
                    <div class="grid grid-cols-2 gap-2">
                      <button 
                        (click)="aspectRatio.set('16:9')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="aspectRatio() === '16:9'"
                        [class.bg-accent-cyan/20]="aspectRatio() === '16:9'"
                        [class.text-accent-cyan]="aspectRatio() === '16:9'"
                        [class.border-text-dim]="aspectRatio() !== '16:9'"
                        [class.text-text-dim]="aspectRatio() !== '16:9'"
                      >16:9</button>
                      <button 
                        (click)="aspectRatio.set('9:16')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="aspectRatio() === '9:16'"
                        [class.bg-accent-cyan/20]="aspectRatio() === '9:16'"
                        [class.text-accent-cyan]="aspectRatio() === '9:16'"
                        [class.border-text-dim]="aspectRatio() !== '9:16'"
                        [class.text-text-dim]="aspectRatio() !== '9:16'"
                      >9:16</button>
                      <button 
                        (click)="aspectRatio.set('2.35:1')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="aspectRatio() === '2.35:1'"
                        [class.bg-accent-cyan/20]="aspectRatio() === '2.35:1'"
                        [class.text-accent-cyan]="aspectRatio() === '2.35:1'"
                        [class.border-text-dim]="aspectRatio() !== '2.35:1'"
                        [class.text-text-dim]="aspectRatio() !== '2.35:1'"
                      >2.35:1</button>
                      <button 
                        (click)="aspectRatio.set('1:1')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="aspectRatio() === '1:1'"
                        [class.bg-accent-cyan/20]="aspectRatio() === '1:1'"
                        [class.text-accent-cyan]="aspectRatio() === '1:1'"
                        [class.border-text-dim]="aspectRatio() !== '1:1'"
                        [class.text-text-dim]="aspectRatio() !== '1:1'"
                      >1:1</button>
                    </div>
                  </div>

                  <!-- Step 4: Duration -->
                  <div>
                    <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">DURATION_SEC</span>
                    <div class="grid grid-cols-2 gap-2">
                      <button 
                        (click)="duration.set(5)"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="duration() === 5"
                        [class.bg-accent-cyan/20]="duration() === 5"
                        [class.text-accent-cyan]="duration() === 5"
                        [class.border-text-dim]="duration() !== 5"
                        [class.text-text-dim]="duration() !== 5"
                      >5s</button>
                      <button 
                        (click)="duration.set(10)"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="duration() === 10"
                        [class.bg-accent-cyan/20]="duration() === 10"
                        [class.text-accent-cyan]="duration() === 10"
                        [class.border-text-dim]="duration() !== 10"
                        [class.text-text-dim]="duration() !== 10"
                      >10s</button>
                    </div>
                  </div>

                  <!-- Step 5: Output Format -->
                  <div>
                    <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">OUTPUT_FORMAT</span>
                    <div class="grid grid-cols-3 gap-2">
                      <button 
                        (click)="outputFormat.set('mp4')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="outputFormat() === 'mp4'"
                        [class.bg-accent-cyan/20]="outputFormat() === 'mp4'"
                        [class.text-accent-cyan]="outputFormat() === 'mp4'"
                        [class.border-text-dim]="outputFormat() !== 'mp4'"
                        [class.text-text-dim]="outputFormat() !== 'mp4'"
                      >MP4</button>
                      <button 
                        (click)="outputFormat.set('mov')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="outputFormat() === 'mov'"
                        [class.bg-accent-cyan/20]="outputFormat() === 'mov'"
                        [class.text-accent-cyan]="outputFormat() === 'mov'"
                        [class.border-text-dim]="outputFormat() !== 'mov'"
                        [class.text-text-dim]="outputFormat() !== 'mov'"
                      >MOV</button>
                      <button 
                        (click)="outputFormat.set('webm')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="outputFormat() === 'webm'"
                        [class.bg-accent-cyan/20]="outputFormat() === 'webm'"
                        [class.text-accent-cyan]="outputFormat() === 'webm'"
                        [class.border-text-dim]="outputFormat() !== 'webm'"
                        [class.text-text-dim]="outputFormat() !== 'webm'"
                      >WEBM</button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Section 3: Output Quality -->
              <div class="border border-accent-cyan/20 bg-black/40 overflow-hidden">
                <button 
                  (click)="toggleSection('quality')"
                  class="w-full px-4 py-2 flex items-center justify-between bg-accent-cyan/5 hover:bg-accent-cyan/10 transition-colors border-b border-accent-cyan/20"
                >
                  <span class="text-[10px] font-mono text-accent-cyan tracking-widest uppercase">03_OUTPUT_QUALITY</span>
                  <mat-icon class="text-[16px] w-[16px] h-[16px] text-accent-cyan transition-transform" [class.rotate-180]="activeSection() === 'quality'">expand_more</mat-icon>
                </button>

                <div class="p-4 flex flex-col gap-4 transition-all duration-300" [class.hidden]="activeSection() !== 'quality'">
                  <div>
                    <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">RESOLUTION</span>
                    <div class="grid grid-cols-2 gap-2">
                      <button 
                        (click)="resolution.set('480p')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="resolution() === '480p'"
                        [class.bg-accent-cyan/20]="resolution() === '480p'"
                        [class.text-accent-cyan]="resolution() === '480p'"
                        [class.border-text-dim]="resolution() !== '480p'"
                        [class.text-text-dim]="resolution() !== '480p'"
                      >480P</button>
                      <button 
                        (click)="resolution.set('720p')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="resolution() === '720p'"
                        [class.bg-accent-cyan/20]="resolution() === '720p'"
                        [class.text-accent-cyan]="resolution() === '720p'"
                        [class.border-text-dim]="resolution() !== '720p'"
                        [class.text-text-dim]="resolution() !== '720p'"
                      >720P</button>
                      <button 
                        (click)="resolution.set('1080p')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="resolution() === '1080p'"
                        [class.bg-accent-cyan/20]="resolution() === '1080p'"
                        [class.text-accent-cyan]="resolution() === '1080p'"
                        [class.border-text-dim]="resolution() !== '1080p'"
                        [class.text-text-dim]="resolution() !== '1080p'"
                      >1080P</button>
                      <button 
                        (click)="resolution.set('1440p')"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="resolution() === '1440p'"
                        [class.bg-accent-cyan/20]="resolution() === '1440p'"
                        [class.text-accent-cyan]="resolution() === '1440p'"
                        [class.border-text-dim]="resolution() !== '1440p'"
                        [class.text-text-dim]="resolution() !== '1440p'"
                      >1440P</button>
                    </div>
                  </div>

                  <div>
                    <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">FRAME_RATE</span>
                    <div class="grid grid-cols-2 gap-2">
                      <button 
                        (click)="fps.set(24)"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="fps() === 24"
                        [class.bg-accent-cyan/20]="fps() === 24"
                        [class.text-accent-cyan]="fps() === 24"
                        [class.border-text-dim]="fps() !== 24"
                        [class.text-text-dim]="fps() !== 24"
                      >24 FPS</button>
                      <button 
                        (click)="fps.set(30)"
                        class="py-1.5 border font-mono text-[9px] transition-colors"
                        [class.border-accent-cyan]="fps() === 30"
                        [class.bg-accent-cyan/20]="fps() === 30"
                        [class.text-accent-cyan]="fps() === 30"
                        [class.border-text-dim]="fps() !== 30"
                        [class.text-text-dim]="fps() !== 30"
                      >30 FPS</button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Section 4: Visual Style -->
              <div class="border border-accent-cyan/20 bg-black/40 overflow-hidden">
                <button 
                  (click)="toggleSection('style')"
                  class="w-full px-4 py-2 flex items-center justify-between bg-accent-cyan/5 hover:bg-accent-cyan/10 transition-colors border-b border-accent-cyan/20"
                >
                  <span class="text-[10px] font-mono text-accent-cyan tracking-widest uppercase">04_VISUAL_STYLE_ENGINE</span>
                  <mat-icon class="text-[16px] w-[16px] h-[16px] text-accent-cyan transition-transform" [class.rotate-180]="activeSection() === 'style'">expand_more</mat-icon>
                </button>

                <div class="p-4 flex flex-col gap-4 transition-all duration-300" [class.hidden]="activeSection() !== 'style'">
                  <div class="grid grid-cols-2 gap-2">
                    <button 
                      (click)="visualStyle.set('cinematic')"
                      class="flex flex-col items-center gap-1 p-2 border font-mono transition-all group"
                      [class.border-accent-cyan]="visualStyle() === 'cinematic'"
                      [class.bg-accent-cyan/10]="visualStyle() === 'cinematic'"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]" [class.text-accent-cyan]="visualStyle() === 'cinematic'">movie</mat-icon>
                      <span class="text-[8px] uppercase tracking-tighter" [class.text-accent-cyan]="visualStyle() === 'cinematic'">CINEMATIC</span>
                    </button>
                    <button 
                      (click)="visualStyle.set('glitch')"
                      class="flex flex-col items-center gap-1 p-2 border font-mono transition-all group"
                      [class.border-accent-cyan]="visualStyle() === 'glitch'"
                      [class.bg-accent-cyan/10]="visualStyle() === 'glitch'"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]" [class.text-accent-cyan]="visualStyle() === 'glitch'">vibration</mat-icon>
                      <span class="text-[8px] uppercase tracking-tighter" [class.text-accent-cyan]="visualStyle() === 'glitch'">GLITCH</span>
                    </button>
                    <button 
                      (click)="visualStyle.set('found_footage')"
                      class="flex flex-col items-center gap-1 p-2 border font-mono transition-all group"
                      [class.border-accent-cyan]="visualStyle() === 'found_footage'"
                      [class.bg-accent-cyan/10]="visualStyle() === 'found_footage'"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]" [class.text-accent-cyan]="visualStyle() === 'found_footage'">videocam</mat-icon>
                      <span class="text-[8px] uppercase tracking-tighter" [class.text-accent-cyan]="visualStyle() === 'found_footage'">FOUND_FOOTAGE</span>
                    </button>
                    <button 
                      (click)="visualStyle.set('vhs')"
                      class="flex flex-col items-center gap-1 p-2 border font-mono transition-all group"
                      [class.border-accent-cyan]="visualStyle() === 'vhs'"
                      [class.bg-accent-cyan/10]="visualStyle() === 'vhs'"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]" [class.text-accent-cyan]="visualStyle() === 'vhs'">settings_backup_restore</mat-icon>
                      <span class="text-[8px] uppercase tracking-tighter" [class.text-accent-cyan]="visualStyle() === 'vhs'">VHS_TAPE</span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Section 5: AI Audio Settings -->
              <div class="border border-accent-cyan/20 bg-black/40 overflow-hidden">
                <button 
                  (click)="toggleSection('audio')"
                  class="w-full px-4 py-2 flex items-center justify-between bg-accent-cyan/5 hover:bg-accent-cyan/10 transition-colors border-b border-accent-cyan/20"
                >
                  <span class="text-[10px] font-mono text-accent-cyan tracking-widest uppercase">05_AI_AUDIO_SETTINGS</span>
                  <mat-icon class="text-[16px] w-[16px] h-[16px] text-accent-cyan transition-transform" [class.rotate-180]="activeSection() === 'audio'">expand_more</mat-icon>
                </button>

                <div class="p-4 flex flex-col gap-4 transition-all duration-300" [class.hidden]="activeSection() !== 'audio'">
                  <div class="flex items-center gap-2 mb-1">
                    <input 
                      type="checkbox" 
                      id="enableMusic" 
                      [checked]="generateMusic()" 
                      (change)="generateMusic.set(!generateMusic())"
                      class="w-3 h-3 accent-accent-cyan"
                    >
                    <label for="enableMusic" class="text-[10px] font-mono text-accent-cyan cursor-pointer">GENERATE_BACKGROUND_SCORE</label>
                  </div>

                  @if (generateMusic()) {
                    <div>
                      <span class="block text-accent-cyan font-mono text-[9px] mb-2 uppercase tracking-widest opacity-50">MUSIC_STYLE</span>
                      <select 
                        [value]="musicStyle()" 
                        (change)="onMusicStyleChange($event)"
                        class="w-full bg-black border border-accent-cyan/30 text-text-primary p-1.5 font-mono text-[10px] focus:outline-none focus:border-accent-cyan"
                      >
                        <option value="dark ambient">DARK_AMBIENT</option>
                        <option value="glitch horror">GLITCH_HORROR</option>
                        <option value="cinematic suspense">CINEMATIC_SUSPENSE</option>
                        <option value="cinematic tension">CINEMATIC_TENSION</option>
                        <option value="lo-fi ghost">LO-FI_GHOST</option>
                        <option value="industrial drone">INDUSTRIAL_DRONE</option>
                        <option value="8-bit chiptune">8-BIT_CHIPTUNE</option>
                        <option value="ambient sci-fi">AMBIENT_SCI-FI</option>
                        <option value="ethereal choir">ETHEREAL_CHOIR</option>
                        <option value="ethereal dreamscape">ETHEREAL_DREAMSCAPE</option>
                        <option value="cyberpunk dystopia">CYBERPUNK_DYSTOPIA</option>
                      </select>
                    </div>
                  }
                </div>
              </div>

              <!-- Step 7: Action -->
              <div class="mt-auto pt-4">
                <button 
                  (click)="generateVideo()"
                  [disabled]="isGenerating() || !selectedImage()"
                  class="w-full py-3 bg-accent-cyan/10 text-accent-cyan border border-accent-cyan hover:bg-accent-cyan/20 transition-colors font-mono disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,242,255,0.1)] text-[12px]"
                >
                  @if (isGenerating()) {
                    <mat-icon class="animate-spin text-[16px] w-[16px] h-[16px]">hourglass_empty</mat-icon>
                    <span>EXECUTING...</span>
                  } @else {
                    <mat-icon class="text-[16px] w-[16px] h-[16px]">play_circle</mat-icon>
                    <span>GENERATE_MV</span>
                  }
                </button>
              </div>
            }
          </div>

          <!-- Right Content (Preview/Result) -->
          <div class="flex-1 bg-black/40 p-10 flex flex-col items-center justify-center relative">
            <!-- Scanline effect for preview -->
            <div class="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-0 bg-[length:100%_2px,3px_100%]"></div>

            @if (isGenerating()) {
              <div class="text-center z-10 w-full max-w-md">
                <div class="flex justify-between mb-2 font-mono text-[10px] text-accent-cyan">
                  <span>PROGRESS: {{ progress() }}%</span>
                  <span class="animate-pulse">{{ statusMessage() }}</span>
                </div>
                <div class="w-full h-2 bg-accent-cyan/10 border border-accent-cyan/30 relative overflow-hidden">
                  <div 
                    class="absolute top-0 left-0 h-full bg-accent-cyan shadow-[0_0_10px_rgba(0,242,255,0.5)] transition-all duration-500 ease-out"
                    [style.width.%]="progress()"
                  ></div>
                  <div class="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.2),transparent)] animate-[shimmer_2s_infinite]"></div>
                </div>
                <p class="mt-4 text-[9px] text-text-dim font-mono uppercase tracking-[2px]">SYSTEM_PROCESSING_VEO_V3.1</p>
              </div>
            } @else if (generatedVideoUrl()) {
              <div class="w-full max-w-3xl z-10 animate-in fade-in duration-700">
                <div class="border border-accent-cyan p-1 bg-black shadow-[0_0_30px_rgba(0,242,255,0.2)]">
                  <div class="flex items-center justify-between px-3 py-2 border-b border-accent-cyan/30 bg-terminal">
                    <span class="text-accent-cyan font-mono text-[10px]">OUTPUT_STREAM_ID: #{{ Math.floor(Math.random() * 10000) }}</span>
                    <a [href]="generatedVideoUrl()" download="ghost_mv.mp4" class="text-accent-cyan hover:text-white transition-colors flex items-center gap-1 font-mono text-[10px]">
                      <mat-icon class="text-[14px] w-[14px] h-[14px]">download</mat-icon>
                      DOWNLOAD
                    </a>
                  </div>
                  <video [src]="generatedVideoUrl()" controls autoplay loop class="w-full object-contain bg-black" [class]="getAspectRatioClass()"></video>
                  
                  @if (generatedMusicUrl()) {
                    <div class="p-3 bg-black/80 border-t border-accent-cyan/30 flex items-center gap-4">
                      <mat-icon class="text-accent-amber animate-pulse">music_note</mat-icon>
                      <div class="flex-1">
                        <p class="text-[10px] font-mono text-accent-amber uppercase mb-1">AI_GENERATED_SCORE: {{ musicStyle() }}</p>
                        <audio [src]="generatedMusicUrl()" controls class="w-full h-8 accent-accent-amber"></audio>
                      </div>
                    </div>
                  }

                  <div class="p-4 bg-black/60 flex flex-col gap-2">
                    <a 
                      [href]="generatedVideoUrl()" 
                      [download]="'ghost_mv.' + outputFormat()" 
                      class="w-full py-3 bg-accent-cyan text-black font-bold font-mono text-sm flex items-center justify-center gap-2 hover:bg-white transition-all shadow-[0_0_20px_rgba(0,242,255,0.4)]"
                    >
                      <mat-icon>download</mat-icon>
                      DOWNLOAD_VIDEO ({{ outputFormat() | uppercase }})
                    </a>
                    @if (generatedMusicUrl()) {
                      <a 
                        [href]="generatedMusicUrl()" 
                        download="ghost_score.wav" 
                        class="w-full py-2 border border-accent-amber text-accent-amber font-mono text-xs flex items-center justify-center gap-2 hover:bg-accent-amber/10 transition-all"
                      >
                        <mat-icon class="text-[16px] w-[16px] h-[16px]">library_music</mat-icon>
                        DOWNLOAD_AI_SCORE
                      </a>
                    }
                  </div>
                </div>
              </div>
            } @else if (selectedImage()) {
              <!-- Real-time Preview -->
              <div class="w-full max-w-2xl z-10 animate-in zoom-in-95 duration-500">
                <div class="border border-accent-cyan/40 p-1 bg-black/80 shadow-[0_0_40px_rgba(0,242,255,0.1)] relative group">
                  <div class="absolute -top-3 -left-3 bg-accent-cyan text-black font-mono text-[8px] px-2 py-0.5 z-20">LIVE_PREVIEW_MODE</div>
                  
                  <div class="flex items-center justify-between px-3 py-1.5 border-b border-accent-cyan/20 bg-terminal/50">
                    <div class="flex gap-3">
                      <span class="text-accent-cyan font-mono text-[9px] flex items-center gap-1">
                        <mat-icon class="text-[10px] w-[10px] h-[10px]">aspect_ratio</mat-icon>
                        {{ aspectRatio() }}
                      </span>
                      <span class="text-accent-cyan font-mono text-[9px] flex items-center gap-1">
                        <mat-icon class="text-[10px] w-[10px] h-[10px]">hd</mat-icon>
                        {{ resolution() | uppercase }}
                      </span>
                    </div>
                    <span class="text-accent-cyan/50 font-mono text-[9px] italic">VISUAL_STYLE: {{ getStyleLabel() }}</span>
                    <button 
                      (click)="isPreviewMuted.set(!isPreviewMuted())"
                      class="ml-2 text-accent-cyan hover:text-white transition-colors"
                      [title]="isPreviewMuted() ? 'Unmute Preview' : 'Mute Preview'"
                    >
                      <mat-icon class="text-[14px] w-[14px] h-[14px]">{{ isPreviewMuted() ? 'volume_off' : 'volume_up' }}</mat-icon>
                    </button>
                  </div>

                  <div class="relative overflow-hidden bg-black flex items-center justify-center" [class]="getAspectRatioClass()">
                    <!-- Simulated Film Grain & Vignette -->
                    <div class="absolute inset-0 pointer-events-none z-10 shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]"></div>
                    <div class="absolute inset-0 pointer-events-none z-10 opacity-30 bg-[url('https://picsum.photos/seed/grain/800/600?blur=10')] mix-blend-overlay animate-pulse"></div>
                    
                    <img 
                      [src]="selectedImage()" 
                      alt="Video preview"
                      class="w-full h-full object-cover transition-all duration-1000"
                      [style.filter]="getPreviewFilter()"
                      referrerpolicy="no-referrer"
                    >

                    <!-- Overlay UI -->
                    <div class="absolute bottom-4 left-4 right-4 z-20">
                      <div class="bg-black/60 border-l-2 border-accent-cyan p-2 backdrop-blur-sm">
                        <p class="text-white font-mono text-[10px] italic line-clamp-2">"{{ prompt() || 'Awaiting narrative input...' }}"</p>
                      </div>
                    </div>
                  </div>

                  <div class="absolute -bottom-2 -right-2 bg-accent-amber text-black font-mono text-[8px] px-2 py-0.5 z-20 animate-pulse">
                    READY_FOR_GENERATION
                  </div>
                </div>
                <p class="text-center mt-4 text-accent-cyan/40 font-mono text-[8px] uppercase tracking-widest">PREVIEW_REPRESENTS_FINAL_COMPOSITION_AND_TONE</p>
              </div>
            } @else {
              <div class="text-center opacity-30 z-10">
                <mat-icon class="text-[80px] w-[80px] h-[80px] text-accent-cyan mb-4">videocam_off</mat-icon>
                <p class="text-accent-cyan font-mono text-sm">AWAITING_INPUT_PARAMETERS</p>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class VideoGenerator implements OnInit {
  Math = Math;
  hasApiKey = signal(false);
  selectedImage = signal<string | null>(null);
  selectedImageBase64 = signal<string | null>(null);
  selectedImageMimeType = signal<string | null>(null);
  prompt = signal('');
  aspectRatio = signal<'16:9' | '9:16' | '2.35:1' | '1:1'>('16:9');
  outputFormat = signal<'mp4' | 'mov' | 'webm'>('mp4');
  duration = signal<5 | 10>(5);
  resolution = signal<'480p' | '720p' | '1080p' | '1440p'>('720p');
  fps = signal<24 | 30>(24);
  visualStyle = signal<'cinematic' | 'glitch' | 'found_footage' | 'vhs'>('cinematic');
  isGenerating = signal(false);
  isEnhancing = signal(false);
  isSuggesting = signal(false);
  suggestedPrompts = signal<string[]>([]);
  statusMessage = signal('');
  progress = signal(0);
  generatedVideoUrl = signal<string | null>(null);
  isDragging = signal(false);
  activeSection = signal<'input' | 'format' | 'quality' | 'audio' | 'style'>('input');

  getAspectRatioClass() {
    switch (this.aspectRatio()) {
      case '16:9': return 'aspect-video';
      case '9:16': return 'aspect-[9/16]';
      case '2.35:1': return 'aspect-[2.35/1]';
      case '1:1': return 'aspect-square';
      default: return 'aspect-video';
    }
  }

  getPreviewFilter() {
    switch (this.visualStyle()) {
      case 'cinematic':
        return 'contrast(1.2) saturate(0.8) brightness(0.9) sepia(0.1)';
      case 'glitch':
        return 'contrast(1.5) saturate(0.2) brightness(1.1) hue-rotate(90deg)';
      case 'found_footage':
        return 'contrast(1.1) saturate(0.5) brightness(0.8) grayscale(0.3) blur(0.5px)';
      case 'vhs':
        return 'contrast(0.9) saturate(1.4) brightness(1.1) sepia(0.2) blur(1px)';
      default:
        return 'none';
    }
  }

  getStyleLabel() {
    switch (this.visualStyle()) {
      case 'cinematic': return 'CINEMATIC_GHOST';
      case 'glitch': return 'GLITCH_HORROR';
      case 'found_footage': return 'FOUND_FOOTAGE';
      case 'vhs': return 'VHS_TAPE_RECOVERY';
      default: return 'DEFAULT_STYLE';
    }
  }
  generateMusic = signal(false);
  musicStyle = signal('dark ambient');
  generatedMusicUrl = signal<string | null>(null);
  isGeneratingMusic = signal(false);
  isPreviewMuted = signal(true);

  toggleSection(section: 'input' | 'format' | 'quality' | 'audio' | 'style') {
    if (this.activeSection() === section) {
      // Keep at least one open or allow closing all? Let's allow closing all for flexibility
      // this.activeSection.set(null as any); 
    } else {
      this.activeSection.set(section);
    }
  }

  onMusicStyleChange(event: Event) {
    this.musicStyle.set((event.target as HTMLSelectElement).value);
  }

  async enhancePrompt() {
    if (!this.prompt() || this.isEnhancing()) return;
    
    this.isEnhancing.set(true);
    try {
      const apiKey = this.getApiKey();
      const ai = new GoogleGenAI({ apiKey });
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Enhance this video generation prompt to be more cinematic, detailed, and evocative for a Thai horror/internet ghost theme. Keep it under 50 words. Original prompt: "${this.prompt()}"`,
        config: {
          systemInstruction: "You are a cinematic prompt engineer specializing in horror and glitch aesthetics. Your goal is to turn simple descriptions into haunting, detailed prompts for video generation."
        }
      });
      
      if (response.text) {
        this.prompt.set(response.text.trim());
      }
    } catch (error) {
      console.error('Error enhancing prompt:', error);
    } finally {
      this.isEnhancing.set(false);
    }
  }

  async suggestPrompts() {
    if (!this.selectedImageBase64() || this.isSuggesting()) return;

    this.isSuggesting.set(true);
    try {
      const apiKey = this.getApiKey();
      const ai = new GoogleGenAI({ apiKey });

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            inlineData: {
              data: this.selectedImageBase64()!,
              mimeType: this.selectedImageMimeType()!
            }
          },
          {
            text: "Based on this image, suggest 3 diverse and haunting video concepts for a 'Ghost Network' theme. Each concept should be a short prompt (under 20 words). Return the results as a simple list."
          }
        ],
        config: {
          systemInstruction: "You are a creative director for a horror film studio. You specialize in 'Internet Ghost' and 'Digital Liminal Space' aesthetics. Provide short, punchy, and evocative prompts."
        }
      });

      if (response.text) {
        const suggestions = response.text
          .split('\n')
          .map(s => s.replace(/^\d+\.\s*/, '').replace(/^-\s*/, '').trim())
          .filter(s => s.length > 5)
          .slice(0, 3);
        this.suggestedPrompts.set(suggestions);
      }
    } catch (error) {
      console.error('Error suggesting prompts:', error);
    } finally {
      this.isSuggesting.set(false);
    }
  }

  async ngOnInit() {
    const win = window as { aistudio?: { hasSelectedApiKey: () => Promise<boolean>, openSelectKey: () => Promise<void> } };
    if (typeof window !== 'undefined' && win.aistudio) {
      this.hasApiKey.set(await win.aistudio.hasSelectedApiKey());
    }
  }

  async selectApiKey() {
    const win = window as { aistudio?: { hasSelectedApiKey: () => Promise<boolean>, openSelectKey: () => Promise<void> } };
    if (typeof window !== 'undefined' && win.aistudio) {
      await win.aistudio.openSelectKey();
      this.hasApiKey.set(true);
    }
  }

  updatePrompt(event: Event) {
    this.prompt.set((event.target as HTMLTextAreaElement).value);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.handleFile(file);
    }
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.handleFile(file);
    }
  }

  private handleFile(file: File) {
    this.selectedImageMimeType.set(file.type);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      this.selectedImage.set(result);
      // Extract base64 part
      const base64 = result.split(',')[1];
      this.selectedImageBase64.set(base64);
    };
    reader.readAsDataURL(file);
  }

  getApiKey(): string {
    try {
      if (typeof process !== 'undefined' && process.env && process.env['API_KEY']) {
        return process.env['API_KEY'];
      }
    } catch {
      // Ignore error
    }
    return typeof GEMINI_API_KEY !== 'undefined' ? GEMINI_API_KEY : '';
  }

  async generateVideo() {
    if (!this.selectedImageBase64() || !this.selectedImageMimeType()) return;

    this.isGenerating.set(true);
    this.progress.set(5);
    this.statusMessage.set('INITIALIZING_GENERATION...');
    this.generatedVideoUrl.set(null);
    this.generatedMusicUrl.set(null);

    try {
      const apiKey = this.getApiKey();
      const ai = new GoogleGenAI({ apiKey });

      // Start Video Generation
      const stylePrompt = `Apply a ${this.getStyleLabel().replace(/_/g, ' ').toLowerCase()} visual style.`;
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: `${this.prompt() || 'A cinematic video based on the image'}. ${stylePrompt}`,
        image: {
          imageBytes: this.selectedImageBase64()!,
          mimeType: this.selectedImageMimeType()!,
        },
        config: {
          numberOfVideos: 1,
          aspectRatio: this.aspectRatio(),
          durationSeconds: this.duration(),
          resolution: this.resolution(),
          fps: this.fps()
        }
      });

      this.statusMessage.set('GENERATING_VISUALS...');
      this.progress.set(15);

      // Start Music Generation in parallel if enabled
      let musicPromise: Promise<string | null> = Promise.resolve(null);
      if (this.generateMusic()) {
        musicPromise = this.generateAiMusic(ai);
      }

      // Simulated progress increments while waiting
      const progressTimer = setInterval(() => {
        const current = this.progress();
        if (current < 85) {
          this.progress.set(current + Math.floor(Math.random() * 3) + 1);
        }
      }, 5000);

      try {
        while (!operation.done) {
          await new Promise(resolve => setTimeout(resolve, 10000));
          const opResult = await ai.operations.getVideosOperation({operation: operation});
          operation = opResult as typeof operation;
        }
      } finally {
        clearInterval(progressTimer);
      }

      this.progress.set(90);
      this.statusMessage.set('FINALIZING_MEDIA_ASSETS...');

      const [videoLink, musicUrl] = await Promise.all([
        Promise.resolve(operation.response?.generatedVideos?.[0]?.video?.uri),
        musicPromise
      ]);
      
      if (videoLink) {
        this.statusMessage.set('FETCHING_VIDEO_DATA...');
        const response = await fetch(videoLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': apiKey,
          },
        });
        
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        this.progress.set(100);
        this.generatedVideoUrl.set(url);
        this.generatedMusicUrl.set(musicUrl);
      } else {
        throw new Error('No video URL returned');
      }

    } catch (error: unknown) {
      console.error('Error generating video:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.statusMessage.set('ERROR: ' + errorMessage);
      if (errorMessage.includes('Requested entity was not found')) {
        this.hasApiKey.set(false);
      }
      setTimeout(() => {
        if (this.isGenerating()) {
           this.isGenerating.set(false);
           this.statusMessage.set('');
        }
      }, 5000);
      return;
    } 
    
    this.isGenerating.set(false);
    this.statusMessage.set('');
  }

  private async generateAiMusic(ai: GoogleGenAI): Promise<string | null> {
    try {
      const musicPrompt = `A ${this.musicStyle()} soundtrack for a video described as: ${this.prompt() || 'cinematic horror'}. Duration: ${this.duration()} seconds.`;
      
      const response = await ai.models.generateContentStream({
        model: "lyria-3-clip-preview",
        contents: musicPrompt,
      });

      let audioBase64 = "";
      let mimeType = "audio/wav";

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
        }
      }

      if (!audioBase64) return null;

      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      return URL.createObjectURL(blob);
    } catch (error) {
      console.error('Error generating music:', error);
      return null;
    }
  }
}
