# Aerobic Dance Music Simulator

## 🧠 How to Create Aerobic Dance Songs (The Theory)

The screenshots below (`Song.png` and `Song 2.png`) are not just examples—they are the core theory and blueprint for creating aerobic dance songs and routines in this app. Study them to understand how to structure your music and routine:

### 1. Song Structure Blueprint (`Song.png`)
![Song Structure](src/Song.png)

- **Shows the ideal breakdown of an aerobic dance song.**
- **Highlights:**
  - Segment order (Aerobic, Second Style, etc.)
  - BPM and beat count for each segment
  - How durations are calculated and distributed
- **Use this as your reference for building your own routine.**

### 2. Segment Details & Timing (`Song 2.png`)
![Segment Details](src/Song%202.png)

- **Shows the timing, BPM, and beat count for each segment.**
- **Highlights:**
  - How to set BPM and beats for each part
  - How the app calculates durations and transitions
- **Use this to fine-tune your song for competition or class.**

**To create your own aerobic dance song:**
1. Decide the order and type of segments (Aerobic, Second Style, etc.)
2. Set the BPM and beat count for each segment as shown in the screenshots
3. The app will calculate durations and transitions automatically
4. Upload your music or use the metronome for each segment

These screenshots are your guide—follow their structure to ensure your routine meets aerobic dance standards and flows smoothly.

---

## 🚀 Features
- **Routine Designer:** Easily add, update, and remove aerobic and second style segments with custom BPM and beat counts.
- **Music & Metronome:** Upload your own `.mp3` or `.wav` files for each segment, or use the built-in metronome for precise timing.
- **Live Simulation:** Watch your routine play out with a dynamic progress bar, beat counter, and segment highlights.
- **Responsive UI:** Clean, mobile-friendly interface styled with Tailwind CSS.
- **Instant Feedback:** Toast notifications for actions, errors, and routine status.
- **Customizable:** Adjust BPM, segment order, durations, and more.

---

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18 or newer recommended)
- npm

### Installation
1. **Clone this repository:**
   ```sh
   git clone https://github.com/Azriy-Nazariee/ad-music-simulator.git
   cd ad-music-simulator
   ```
2. **Install dependencies:**
   ```sh
   npm install
   ```

### Running the App
Start the development server:
```sh
npm run dev
```
Then open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🎵 Usage Tips
- Click **Play Routine** to start the simulation.
- Add or update segments using the sidebar form.
- Upload audio files for each segment or use the metronome toggle.
- Adjust BPM and beat counts as needed for each segment.
- The header logo is located at `src/MAFA.png` and can be changed as desired.

---

## 📁 File Structure
- `src/BeatsBPM.jsx` — Main React component for the simulator UI and logic.
- `src/index.css` — Tailwind CSS imports and custom styles.
- `src/MAFA.png` — Logo used in the header.
- `src/Song.png`, `src/Song 2.png` — Example screenshots for documentation.

---

## 🚀 Features
- **Routine Designer:** Easily add, update, and remove aerobic and second style segments with custom BPM and beat counts.
- **Music & Metronome:** Upload your own `.mp3` or `.wav` files for each segment, or use the built-in metronome for precise timing.
- **Live Simulation:** Watch your routine play out with a dynamic progress bar, beat counter, and segment highlights.
- **Responsive UI:** Clean, mobile-friendly interface styled with Tailwind CSS.
- **Instant Feedback:** Toast notifications for actions, errors, and routine status.
- **Customizable:** Adjust BPM, segment order, durations, and more.