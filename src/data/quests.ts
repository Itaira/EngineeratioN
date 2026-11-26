import type { Quest } from "@/lib/content/schema";

/**
 * Quests written at build time (design section 5.5): tools, mini-projects, competitions, a GitHub
 * portfolio and preparing for a student position. Each is doable by a second-year EE student with
 * free software and a cheap board, and ends with a resume line written the way it would go on a CV.
 * Competitions and programmes stay generic on purpose: no invented names, dates or prizes.
 * The model adds one more each week (`source: 'ai'`, see src/lib/content/generate/quest.ts).
 */
const quest = (slug: string, q: Omit<Quest, "id" | "source">): Quest => ({ id: `seed/${slug}`, source: "seed", ...q });

export const SEED_QUESTS: Quest[] = [
  quest("git-basics", {
    title: "Put your coursework under Git",
    why: "Every engineering team uses version control. Learning it on your own homework costs nothing and shows on day one of a job.",
    steps: [
      "Install Git and set your name and email with git config.",
      "Turn one course's homework folder into a repository and make small commits with clear messages.",
      "Make a branch for one exercise, change something, and merge it back.",
      "Create a GitHub account, push the repository, and add a short README.",
    ],
    resumeBullet: "Managed coursework code in Git with branches, merges and a clean commit history, published on GitHub",
    category: "tool",
  }),
  quest("python-for-engineers", {
    title: "Python for engineers: NumPy and Matplotlib",
    why: "Python is how engineers check a calculation, plot a measurement or automate a test. You already know the language; this is the engineering toolkit.",
    steps: [
      "Install Python with NumPy, SciPy and Matplotlib, and open a Jupyter notebook.",
      "Plot the partial sums of a square wave's Fourier series for 1, 5 and 25 harmonics.",
      "Solve a homework circuit's equations with numpy.linalg.solve and check the answer by hand.",
      "Save the notebook to GitHub with a sentence on what each plot shows.",
    ],
    resumeBullet: "Wrote Python (NumPy, SciPy, Matplotlib) notebooks to simulate Fourier series and solve circuit equations from coursework",
    category: "tool",
  }),
  quest("ltspice-filters", {
    title: "Simulate filters in LTspice",
    why: "LTspice is free and used across the analog industry. Simulating before building is the habit that saves boards.",
    steps: [
      "Install LTspice and draw an RC low-pass filter with R = 1 kΩ and C = 100 nF.",
      "Run an AC sweep, find the −3 dB point, and compare it with 1/(2πRC).",
      "Run a transient step response and measure the time constant on the plot.",
      "Add an inductor to make a series RLC and find the resonance and the bandwidth.",
    ],
    resumeBullet: "Simulated RC and RLC filters in LTspice (AC sweep and transient) and matched cutoff and resonance to hand calculations",
    category: "tool",
  }),
  quest("kicad-first-pcb", {
    title: "Design your first PCB in KiCad",
    why: "A board you designed yourself is one of the strongest lines a student can show. KiCad is free and professional-grade.",
    steps: [
      "Install KiCad and draw the schematic of a 555 timer LED blinker.",
      "Assign footprints and lay out a small two-layer board.",
      "Run the design rule check (DRC) and fix every error.",
      "Export Gerber files and view them in KiCad's Gerber viewer. Optionally order five boards from a PCB maker.",
    ],
    resumeBullet: "Designed a two-layer 555 timer PCB in KiCad, from schematic and footprints to layout, DRC and Gerber files",
    category: "tool",
  }),
  quest("verilog-fpga-blinky", {
    title: "Verilog on an FPGA board: blink, then count",
    why: "FPGAs and hardware description languages are core to chip design and defence electronics in Israel. Your first blinking LED in hardware is a real milestone.",
    steps: [
      "Get an FPGA development board and its free toolchain (Vivado for AMD boards, Quartus Prime Lite for Intel boards, or Yosys and nextpnr for Lattice iCE40).",
      "Write a Verilog counter that blinks an LED at 1 Hz from the board clock.",
      "Write a testbench and simulate it in Icarus Verilog, looking at the waveform in GTKWave.",
      "Synthesize, program the board, and extend it to show a count on four LEDs with a debounced button.",
    ],
    resumeBullet: "Wrote and simulated Verilog modules (counter, button debouncer) with testbenches and ran them on an FPGA development board",
    category: "tool",
  }),
  quest("fpga-uart", {
    title: "Send text from an FPGA over UART",
    why: "A UART is the classic second FPGA project: a real protocol, exact timing, and something you can see on your laptop.",
    steps: [
      "Read how a UART frame works: start bit, eight data bits, stop bit, and the baud rate.",
      "Write a Verilog UART transmitter with a baud-rate generator.",
      "Simulate it and check the bit timing in the waveform.",
      "Send \"Hello\" from the board to a serial terminal on your laptop.",
    ],
    resumeBullet: "Implemented a UART transmitter in Verilog on an FPGA and verified it in simulation and against a PC serial terminal",
    category: "tool",
  }),
  quest("matlab-signals", {
    title: "Signal processing in MATLAB",
    why: "MATLAB is still the common language of signals, control and communications teams. A small audio project makes the FFT feel real.",
    steps: [
      "Get MATLAB (check your university's software page for a student licence) or use MATLAB Online or GNU Octave.",
      "Record a few seconds of audio, load it, and plot its spectrum with fft.",
      "Add a hum at 50 Hz and design a filter that removes it.",
      "Plot the spectrum before and after, and listen to both.",
    ],
    resumeBullet: "Analysed and filtered recorded audio in MATLAB with the FFT and digital filter design",
    category: "tool",
  }),
  quest("linux-command-line", {
    title: "Live on the Linux command line for a week",
    why: "Embedded boards, lab servers and chip design tools all run Linux. Being at home in a terminal is assumed in most technical jobs.",
    steps: [
      "Get a Linux shell: WSL on Windows, a virtual machine, or a spare laptop with Ubuntu.",
      "Do a week of coursework from the terminal: navigate, edit files, install packages, use grep and pipes.",
      "Write a bash script that runs your Python homework and saves its plots into a dated folder.",
      "Set up SSH keys and use them to push to GitHub.",
    ],
    resumeBullet: "Set up and used a Linux development environment (bash, SSH, package management, shell scripts) for engineering coursework",
    category: "tool",
  }),
  quest("arduino-sensor-logger", {
    title: "An Arduino sensor logger",
    why: "Reading a real sensor and seeing the numbers move is the fastest way into embedded systems.",
    steps: [
      "Get an Arduino Uno or Nano and a temperature or light sensor that talks I2C.",
      "Read the sensor and print the values over serial once a second.",
      "Log a few hours of data on your laptop with a small Python script.",
      "Plot the log and write two lines on what you see.",
    ],
    resumeBullet: "Built an Arduino sensor logger that reads an I2C sensor and streams the data to a Python script for plotting",
    category: "tool",
  }),
  quest("stm32-peripherals", {
    title: "Program an STM32 in C",
    why: "STM32 microcontrollers are everywhere in industry. Moving from Arduino to registers, timers and interrupts is the step employers look for.",
    steps: [
      "Get an STM32 Nucleo board and install STM32CubeIDE.",
      "Blink an LED from a timer interrupt instead of a delay loop.",
      "Dim an LED with PWM and read a potentiometer with the ADC.",
      "Print the ADC reading over UART and push the project to GitHub.",
    ],
    resumeBullet: "Programmed an STM32 microcontroller in C (GPIO, timer interrupts, PWM, ADC, UART) with STM32CubeIDE",
    category: "tool",
  }),
  quest("esp32-wifi-sensor", {
    title: "A Wi-Fi sensor on an ESP32",
    why: "The ESP32 puts Wi-Fi on a cheap board, so one weekend gets you a connected device you can show on your phone.",
    steps: [
      "Set up an ESP32 board with the Arduino core or ESP-IDF.",
      "Connect it to your Wi-Fi and serve a simple web page from the board.",
      "Show a live sensor reading on the page that refreshes every few seconds.",
    ],
    resumeBullet: "Built a Wi-Fi connected ESP32 sensor node that serves live readings on a local web page",
    category: "tool",
  }),
  quest("bench-instruments", {
    title: "Own the oscilloscope",
    why: "Labs go faster and debugging gets easier once the scope, the function generator and the multimeter feel like extensions of your hands.",
    steps: [
      "Compensate a scope probe on the calibration output and see what a badly compensated probe does to a square wave.",
      "Trigger cleanly on a single edge and measure rise time, frequency and peak-to-peak with the cursors.",
      "Feed a sine from the function generator through an RC circuit and measure the phase shift.",
    ],
    resumeBullet: "Measured and debugged circuits with an oscilloscope, function generator and multimeter, including probe compensation and triggering",
    category: "tool",
  }),
  quest("read-a-datasheet", {
    title: "Read a datasheet end to end",
    why: "Engineers spend more time in datasheets than in textbooks. Knowing where the real limits hide is a skill on its own.",
    steps: [
      "Pick a common part, such as the LM358 op-amp or the NE555 timer, and download its datasheet.",
      "Find the absolute maximum ratings, the supply range and the input and output limits.",
      "Find one typical application circuit and redraw it in LTspice.",
      "Write a five-line cheat sheet of the numbers you would check before using it.",
    ],
    resumeBullet: "Selected and checked components from datasheets (absolute maximum ratings, electrical characteristics, application circuits)",
    category: "tool",
  }),
  quest("latex-lab-report", {
    title: "Write a lab report in LaTeX",
    why: "Clean equations and figures make every report and every future thesis easier. LaTeX is the standard in engineering papers.",
    steps: [
      "Open an Overleaf account or install a LaTeX distribution.",
      "Rewrite one past lab report with sections, numbered equations and a table.",
      "Insert the plots from your Python or MATLAB scripts and reference them in the text.",
    ],
    resumeBullet: "Wrote technical lab reports in LaTeX with numbered equations, tables and figures generated from analysis scripts",
    category: "tool",
  }),
  quest("audio-spectrum-analyser", {
    title: "Build a live audio spectrum analyser",
    why: "This is Harmonic Analysis you can hear: whistle into the laptop and watch your own Fourier transform move.",
    steps: [
      "Read microphone audio in Python with the sounddevice library.",
      "Take the FFT of short windows of samples and apply a Hann window.",
      "Draw the spectrum live with Matplotlib and label the strongest frequency.",
      "Record a short screen video of it working and put it in the README.",
    ],
    resumeBullet: "Built a real-time audio spectrum analyser in Python using the FFT, windowing and a live Matplotlib display",
    category: "project",
  }),
  quest("op-amp-preamp", {
    title: "Design and build an op-amp microphone preamp",
    why: "The full loop of design, simulate, build and measure on one small circuit is exactly what a first engineering job looks like.",
    steps: [
      "Choose a gain of about 100 and design a non-inverting op-amp stage on a single supply.",
      "Simulate it in LTspice and check the gain and the bandwidth.",
      "Build it on a breadboard with an electret microphone.",
      "Measure the gain and bandwidth on the scope and compare them with the simulation.",
    ],
    resumeBullet: "Designed, simulated in LTspice and built an op-amp microphone preamplifier, then measured its gain and bandwidth on the bench",
    category: "project",
  }),
  quest("line-follower-robot", {
    title: "A line-following robot with a PID loop",
    why: "Sensors, motors and a feedback loop on one cheap chassis. It is a preview of your Control course you can watch drive.",
    steps: [
      "Get a two-wheel robot chassis, a motor driver, IR line sensors and an Arduino.",
      "Drive the motors and read the sensors.",
      "Write a PID controller that keeps the robot on a taped line.",
      "Tune the gains on a track with curves and film the result.",
    ],
    resumeBullet: "Built a line-following robot with an Arduino, IR sensors and a PID controller tuned on a curved track",
    category: "project",
  }),
  quest("monte-carlo-channel", {
    title: "Simulate a noisy channel with Monte Carlo",
    why: "Your probability course, used the way communications engineers use it: to estimate how often a bit flips.",
    steps: [
      "Simulate sending random bits as +1 and −1 with Gaussian noise added in Python.",
      "Count the bit errors for several noise levels and plot the error rate on a log scale.",
      "Compare the simulation with the Q-function formula from your course.",
    ],
    resumeBullet: "Wrote Monte Carlo simulations in Python to estimate the bit error rate of a noisy channel and matched them to theory",
    category: "project",
  }),
  quest("student-hackathon", {
    title: "Build something at a hackathon",
    why: "Shipping a demo in a weekend with a team teaches scoping, splitting work and presenting under time pressure.",
    steps: [
      "Find a student hackathon run by your university or a student organisation.",
      "Form a team of three or four with at least one non-EE student.",
      "Pick one problem you can demo in the time, and cut everything else.",
      "Present a working demo, even a rough one, and put the code on GitHub.",
    ],
    resumeBullet: "Built a working prototype with a team of four at a student hackathon, from idea to live demo",
    category: "competition",
  }),
  quest("engineering-competition-team", {
    title: "Join a student engineering competition team",
    why: "Robotics, drone, satellite and vehicle teams give you a real system, real deadlines and teammates from other years.",
    steps: [
      "Find the student teams at your university that enter a university or national engineering competition.",
      "Go to an open meeting and ask which electronics tasks are open.",
      "Take one small, well-defined task (a sensor board, a wiring harness, a power supply) and finish it.",
    ],
    resumeBullet: "Contributed to the electronics subsystem of a student competition team, designing and testing a sensor and power board",
    category: "competition",
  }),
  quest("programming-contests", {
    title: "Solve 30 problems and enter a timed contest",
    why: "Algorithm practice sharpens the coding interviews that most chip and software teams run, even for EE students.",
    steps: [
      "Make an account on an online judge such as Codeforces or LeetCode.",
      "Solve 30 easy and medium problems in Python or C++ over a month.",
      "Enter one timed online contest and read the editorial for the problems you missed.",
    ],
    resumeBullet: "Solved 30+ algorithmic problems in Python and C++ and competed in timed online programming contests",
    category: "competition",
  }),
  quest("github-portfolio", {
    title: "Turn your GitHub into a portfolio",
    why: "Recruiters for student positions open your GitHub. Three documented projects say more than a list of courses.",
    steps: [
      "Write a profile README: who you are, what you are studying, what you build.",
      "Pick your best three projects and pin them.",
      "Give each a README with a photo or plot, what it does, how to run it, and what you learned.",
      "Put the GitHub link at the top of your CV.",
    ],
    resumeBullet: "Published an engineering portfolio on GitHub with documented projects, schematics, code and measured results",
    category: "portfolio",
  }),
  quest("project-write-up", {
    title: "Write up one project as a case study",
    why: "Explaining a design clearly is half of engineering. A one-page write-up gives interviewers something to ask about.",
    steps: [
      "Pick a project you finished, even a small one.",
      "Write one page: the goal, the design choices, one problem you hit and how you fixed it, and the results with a plot.",
      "Publish it in the project's README or as a short post, and ask a friend to read it cold.",
    ],
    resumeBullet: "Documented an electronics project end to end (goal, design choices, debugging, measured results) as a public write-up",
    category: "portfolio",
  }),
  quest("student-position-prep", {
    title: "Get ready for a student position",
    why: "Many Israeli tech companies hire EE students part-time from the second or third year. Being ready when a role opens is most of the work.",
    steps: [
      "Write a one-page CV: education, three projects from your quests, and a skills line.",
      "List ten companies or teams you would like to work in (chips, embedded, communications, medical devices, startups) and how each hires students.",
      "Practise explaining your best project in two minutes, and answer ten classic questions on circuits, digital logic and C.",
      "Do one mock interview with a friend or a student a year ahead, then apply to five roles.",
    ],
    resumeBullet: "Skills: Python, C, MATLAB, LTspice, KiCad, Verilog, Git, Linux, oscilloscope and bench instruments",
    category: "career",
  }),
  quest("tutor-first-years", {
    title: "Tutor a first-year course",
    why: "Teaching Calculus or Physics 1 to someone else locks it in for you, pays a little, and shows you can explain technical ideas.",
    steps: [
      "Pick a first-year course you did well in.",
      "Offer help through your faculty's student tutoring or a first-year group chat.",
      "Run at least four sessions and keep a note of the questions people get stuck on.",
    ],
    resumeBullet: "Tutored first-year engineering students in Calculus and Physics in weekly one-to-one and small-group sessions",
    category: "career",
  }),
];
