import { useState, useEffect, useRef } from "react";
import { Atmosphere } from "./atmosphere";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  Play,
  Pause,
  Plus,
  Menu,
  X,
  Feather,
  CalendarCheck,
  ChartSpline,
} from "lucide-react";
import { AuthForm, Modal } from "./forms";

const scenes = [
  { file: "dusk", label: "Golden hour", src: "/dusk-hd.webp" },
  { file: "meadow", label: "Open meadow", src: "/meadow.webp" },
  { file: "midnight", label: "Midnight desk", src: "/midnight.webp" },
];
const steps = [
  [
    "Rate your day",
    "Write a few lines and Hiyori suggests a score from 1 to 10 based on your tone. You can always pick your own.",
  ],
  [
    "Write what mattered",
    "Add a few words about what went well or what felt hard. Check off a habit and log sleep, exercise or focus time if you like.",
  ],
  [
    "Look back",
    "Compare today with yesterday. As your journal grows, look at your week or month to see what your better days have in common.",
  ],
];
const features = [
  [
    Feather,
    "Daily journal",
    "Search old entries by date or by a word you remember. Revisit your best days and the ones that challenged you.",
  ],
  [
    CalendarCheck,
    "Habit streaks",
    "Choose a routine you care about, like reading before bed. Check it off each day and see how long your streak lasts.",
  ],
  [
    ChartSpline,
    "Personal trends",
    "Explore 7, 30 or 90 days of ratings, sleep, focus and exercise. Open any square in your year to revisit that day.",
  ],
] as const;
const questions = [
  [
    "Can I try Hiyori without an account?",
    "Yes. Try the demo to explore a sample journal and make changes in this tab. Demo entries disappear when the tab closes and stay separate from your account.",
  ],
  [
    "Who can read my journal?",
    "Your journal is private by default. If you create a sharing link, anyone with it can see your dates, ratings and streaks. Your writing, habits and health metrics stay private. You can revoke the link at any time.",
  ],
  [
    "What if I miss a day?",
    "Open your year in pixels and select a past date to add an entry. You can also go back through your habit tracker one week at a time.",
  ],
  [
    "Can I take my entries with me?",
    "Yes. Open your account menu and select Export my data to download your entries and habit history as a JSON file.",
  ],
];

export function Fireflies() {
  return (
    <div className="fireflies" aria-hidden="true">
      {Array.from({ length: 44 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 47) % 101) + "%",
            top: 54 + ((i * 29) % 49) + "%",
            width: 2 + (i % 3),
            animationDelay: -(i * 1.37) + "s",
            animationDuration: 6 + (i % 7) + "s",
          }}
        />
      ))}
    </div>
  );
}

function Wordmark() {
  return (
    <a className="brand" href="#home" aria-label="Hiyori home">
      <img src="/sun.svg" alt="" />
      Hiyori
    </a>
  );
}

export function Landing({
  paused,
  toggleMotion,
  tryDemo,
}: {
  paused: boolean;
  toggleMotion: () => void;
  tryDemo: () => void;
}) {
  const [scene, setScene] = useState(0);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [menu, setMenu] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const landing = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menu) return;
    function dismiss(event: Event) {
      if (!bar.current?.contains(event.target as Node)) setMenu(false);
    }
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(false);
        bar.current?.querySelector<HTMLButtonElement>(".hamburger")?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);
  useEffect(() => {
    if (paused || !landing.current) return;
    const chapters = landing.current.querySelectorAll(".chapter, .closing");
    const observer = new IntersectionObserver(
      (changes) => {
        for (const change of changes) {
          if (change.isIntersecting) {
            change.target.classList.add("entered");
            observer.unobserve(change.target);
          }
        }
      },
      { rootMargin: "0px 0px -4% 0px" },
    );
    chapters.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [paused]);
  const signup = () => setAuthMode("signup");
  const start = (
    <button className="start" onClick={signup}>
      Start journaling <ArrowUpRight />
    </button>
  );
  const links = (
    <>
      <a href="#how-it-works">How it works</a>
      <a href="#features">Features</a>
      <a href="#faq">FAQ</a>
    </>
  );
  return (
    <div className={"site landing" + (paused ? " paused" : "")}>
      <main ref={landing}>
        <section id="home" className={"vista scene-" + scenes[scene].file}>
          <div className="scenery" aria-hidden="true">
            {scenes.map(({ file, src }, i) => (
              <picture key={file} className={i === scene ? "visible" : ""}>
                {file === "dusk" && (
                  <source
                    media="(max-aspect-ratio: 3/4)"
                    srcSet="/dusk-portrait.webp"
                  />
                )}
                <img
                  alt=""
                  src={src}
                  fetchPriority={i === 0 ? "high" : "low"}
                />
              </picture>
            ))}
          </div>
          <div className="twilight" aria-hidden="true" />
          <Atmosphere
            paused={paused || !!authMode}
            scene={scenes[scene].file}
          />
          <div className="sky" aria-hidden="true">
            {Array.from({ length: 35 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 39) % 99) + "%",
                  top: ((i * 17) % 37) + "%",
                  animationDelay: -i * 0.71 + "s",
                }}
              />
            ))}
            <div className="shootingStar" />
          </div>
          <header className="welcomeBar" ref={bar}>
            <Wordmark />
            <div
              className={"welcomeLinks" + (menu ? " expanded" : "")}
              id="welcome-links"
              onClick={() => setMenu(false)}
            >
              {links}
            </div>
            <div className="entryLinks">
              <button
                className="signIn"
                onClick={() => {
                  setMenu(false);
                  setAuthMode("login");
                }}
              >
                Log in <ArrowUpRight />
              </button>
              <button
                className="hamburger"
                aria-label="Menu"
                aria-expanded={menu}
                aria-controls="welcome-links"
                onClick={() => setMenu(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </header>
          <div className="welcomeCopy">
            <h1>
              Your life, <em>day by day.</em>
            </h1>
            <p>
              A private journal to capture your days, build habits,
              <br className="wideBreak" /> and see how you grow over time.
            </p>
            <div className="welcomeActions">
              {start}
              <button className="try" onClick={tryDemo}>
                <Play />
                Try demo
              </button>
            </div>
          </div>
          <aside
            className="verticalMotto"
            lang="ja"
            aria-label="Treasure each day"
          >
            一日一日を大切に<span>日和</span>
          </aside>
          <div className="sceneBar">
            <div
              className="sceneChoices"
              role="group"
              aria-label="Background scene"
            >
              {scenes.map(({ file, label }, i) => (
                <button
                  key={file}
                  onClick={() => setScene(i)}
                  aria-label={label}
                  title={label}
                  aria-pressed={i === scene}
                >
                  <img src={"/" + file + "-thumb.webp"} alt="" />
                </button>
              ))}
            </div>
            <a className="discover" href="#how-it-works">
              Scroll to explore
              <ChevronDown />
            </a>
            <button
              className="motion"
              aria-label={paused ? "Play animation" : "Pause animation"}
              title={paused ? "Play animation" : "Pause animation"}
              onClick={toggleMotion}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        </section>
        <section id="how-it-works" className="chapter">
          <div className="chapterArt">
            <img
              loading="lazy"
              src="/meadow.webp"
              alt="A writer at a computer in a sunny meadow"
            />
          </div>
          <div className="chapterCopy">
            <div className="kicker">
              <span lang="ja">使い方</span>How it works
            </div>
            <h2>
              A minute for <em>today.</em>
            </h2>
            <ol>
              {steps.map(([title, description], i) => (
                <li key={title}>
                  <span>0{i + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <button className="textAction" onClick={tryDemo}>
              Explore the demo <ArrowRight />
            </button>
          </div>
        </section>
        <section className="afterHours" id="features">
          <div className="chapter">
            <div className="chapterCopy">
              <div className="kicker">
                <span lang="ja">記録</span>Features
              </div>
              <h2>
                What makes a <em>good day?</em>
              </h2>
              <ul>
                {features.map(([Icon, title, description]) => (
                  <li key={title}>
                    <Icon />
                    <div>
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="chapterArt">
              <img
                loading="lazy"
                src="/midnight.webp"
                alt="A late night at a desk surrounded by glowing screens"
              />
            </div>
          </div>
        </section>
        <section id="faq" className="chapter faq">
          <div>
            <div className="kicker">
              <span lang="ja">質問</span> FAQ
            </div>
            <h2>
              Before you <em>begin.</em>
            </h2>
          </div>
          <div>
            {questions.map(([title, body]) => (
              <details key={title}>
                <summary>
                  {title} <Plus />
                </summary>
                <p>{body}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="closing">
          <h2>
            How was <em>your day?</em>
          </h2>
          {start}
        </section>
      </main>
      <footer>
        <Wordmark />
        <a href="#home">Back to top ↑</a>
      </footer>
      {authMode && (
        <Modal close={() => setAuthMode(null)}>
          <AuthForm
            signup={authMode === "signup"}
            onSuccess={() => location.assign("/")}
          />
        </Modal>
      )}
    </div>
  );
}
