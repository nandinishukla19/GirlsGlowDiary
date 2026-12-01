import { useEffect, useState } from "react";
import {
  Heart, Home, BookHeart, CalendarDays, Sparkles, Smile,
  Target, Wallet, Sun, Moon, Flower2, Trash2, Plus,
  Droplets, Dumbbell, Gift, ShoppingBag, Trophy,
  RotateCcw, LogOut
} from "lucide-react";
import { supabase } from "./supabase";
import Auth from "./Auth";
import "./App.css";

const menu = [
  { name: "Dashboard", icon: Home },
  { name: "Glow Routines", icon: Sparkles },
  { name: "My Diary", icon: BookHeart },
  { name: "Planner", icon: CalendarDays },
  { name: "Mood Tracker", icon: Smile },
  { name: "Habit Tracker", icon: Target },
  { name: "Budget Tracker", icon: Wallet },
  { name: "Fitness Tracker", icon: Dumbbell },
  { name: "Birthdays", icon: Gift },
  { name: "Wishlist", icon: ShoppingBag },
  { name: "Word Game", icon: Trophy }
];

const days = [
  "Monday", "Tuesday", "Wednesday", "Thursday",
  "Friday", "Saturday", "Sunday"
];

const moods = ["😊", "🥰", "😌", "😴", "😢", "😤", "🤩"];

const morningDefaults = [
  "Drink water",
  "Wash face",
  "Apply moisturiser",
  "Apply sunscreen",
  "Eat a healthy breakfast"
];

const nightDefaults = [
  "Remove makeup",
  "Cleanse face",
  "Apply night moisturiser",
  "Brush teeth",
  "Read for 10 minutes"
];

const initialData = {
  diary: [],
  tasks: [],
  moods: [],
  habits: [],
  habitChecks: {},
  transactions: [],
  workouts: [],
  water: 0,
  birthdays: [],
  wishlist: [],
  morning: {},
  night: {},
  wordWins: []
};

function readLocalData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("girls-glow-data") || "{}"
    );
    return { ...initialData, ...saved };
  } catch {
    return initialData;
  }
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function App() {
  const [session, setSession] = useState(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [data, setData] = useState(initialData);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const [active, setActive] = useState("Dashboard");
  const [diaryText, setDiaryText] = useState("");
  const [taskText, setTaskText] = useState("");
  const [selectedDay, setSelectedDay] = useState(
    days[(new Date().getDay() + 6) % 7]
  );
  const [moodNote, setMoodNote] = useState("");
  const [habitText, setHabitText] = useState("");
  const [transaction, setTransaction] = useState({
    title: "",
    amount: "",
    type: "expense"
  });
  const [workout, setWorkout] = useState({
    title: "",
    minutes: ""
  });
  const [birthday, setBirthday] = useState({
    name: "",
    date: ""
  });
  const [wish, setWish] = useState("");
  const [guess, setGuess] = useState("");
  const [gameMessage, setGameMessage] = useState("");
  const [wordIndex, setWordIndex] = useState(0);

  const words = [
    "GLOWY", "SMILE", "HEART", "BLOOM",
    "DREAM", "HAPPY", "SHINE"
  ];

  const secretWord = words[wordIndex % words.length];

  // Check whether the user is logged in.
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error("Session error:", error.message);
      }

      setSession(data?.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        if (_event === "PASSWORD_RECOVERY") {
          setIsPasswordRecovery(true);
        }
        setSession(newSession);
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load this user's private data from Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadUserData() {
      if (!session?.user?.id) {
        setData(initialData);
        setDataReady(false);
        setDataLoading(false);
        return;
      }

      setDataReady(false);
      setDataLoading(true);
      setSaveMessage("");

      try {
        const { data: cloudData, error } = await supabase
          .from("user_data")
          .select("data")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (error) throw error;

        if (cancelled) return;

        if (cloudData) {
          setData({
            ...initialData,
            ...(cloudData.data || {})
          });
        } else {
          // Bring forward existing browser data for the first account.
          const oldData = readLocalData();

          const { error: insertError } = await supabase
            .from("user_data")
            .insert({
              user_id: session.user.id,
              data: oldData
            });

          if (insertError) throw insertError;

          if (cancelled) return;

          setData(oldData);
          localStorage.removeItem("girls-glow-data");
        }

        setDataReady(true);
      } catch (error) {
        console.error("Could not load your data:", error);
        if (!cancelled) {
          setSaveMessage(
            "We couldn't load your cloud data. Please refresh and try again."
          );
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    loadUserData();

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id]);

  // Automatically save changes to the logged-in user's cloud data.
  useEffect(() => {
    if (!session?.user?.id || !dataReady) return;

    const userId = session.user.id;

    const timer = setTimeout(async () => {
      setSaveMessage("");

      const { error } = await supabase
        .from("user_data")
        .upsert(
          {
            user_id: userId,
            data,
            updated_at: new Date().toISOString()
          },
          { onConflict: "user_id" }
        );

      if (error) {
        console.error("Cloud save error:", error);
        setSaveMessage("Couldn't save changes. Please check your internet.");
      } else {
        setSaveMessage("All changes saved 💗");
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [data, dataReady, session?.user?.id]);

  function update(key, value) {
    setData(prev => ({ ...prev, [key]: value }));
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
    }
  }

  function addDiary() {
    if (!diaryText.trim()) return;

    update("diary", [
      {
        id: Date.now(),
        text: diaryText.trim(),
        date: todayKey()
      },
      ...data.diary
    ]);

    setDiaryText("");
  }

  function addTask() {
    if (!taskText.trim()) return;

    update("tasks", [
      ...data.tasks,
      {
        id: Date.now(),
        text: taskText.trim(),
        day: selectedDay,
        done: false
      }
    ]);

    setTaskText("");
  }

  function toggleTask(id) {
    update(
      "tasks",
      data.tasks.map(t =>
        t.id === id ? { ...t, done: !t.done } : t
      )
    );
  }

  function addMood(mood) {
    update("moods", [
      {
        id: Date.now(),
        mood,
        note: moodNote,
        date: todayKey()
      },
      ...data.moods.filter(m => m.date !== todayKey())
    ]);

    setMoodNote("");
  }

  function addHabit() {
    if (!habitText.trim()) return;

    update("habits", [
      ...data.habits,
      { id: Date.now(), name: habitText.trim() }
    ]);

    setHabitText("");
  }

  function toggleHabit(id) {
    const key = todayKey();

    update("habitChecks", {
      ...data.habitChecks,
      [key]: {
        ...(data.habitChecks[key] || {}),
        [id]: !data.habitChecks[key]?.[id]
      }
    });
  }

  function addTransaction() {
    if (
      !transaction.title.trim() ||
      Number(transaction.amount) <= 0
    ) return;

    update("transactions", [
      {
        id: Date.now(),
        ...transaction,
        amount: Number(transaction.amount),
        date: todayKey()
      },
      ...data.transactions
    ]);

    setTransaction({
      title: "",
      amount: "",
      type: "expense"
    });
  }

  function addWorkout() {
    if (
      !workout.title.trim() ||
      Number(workout.minutes) <= 0
    ) return;

    update("workouts", [
      {
        id: Date.now(),
        ...workout,
        minutes: Number(workout.minutes),
        date: todayKey()
      },
      ...data.workouts
    ]);

    setWorkout({ title: "", minutes: "" });
  }

  function addBirthday() {
    if (!birthday.name.trim() || !birthday.date) return;

    update("birthdays", [
      ...data.birthdays,
      { id: Date.now(), ...birthday }
    ]);

    setBirthday({ name: "", date: "" });
  }

  function addWish() {
    if (!wish.trim()) return;

    update("wishlist", [
      ...data.wishlist,
      {
        id: Date.now(),
        text: wish.trim(),
        done: false
      }
    ]);

    setWish("");
  }

  function removeItem(key, id) {
    update(
      key,
      data[key].filter(item => item.id !== id)
    );
  }

  function toggleRoutine(type, index) {
    const key = todayKey();
    const current = data[type][key] || [];

    const defaults =
      type === "morning" ? morningDefaults : nightDefaults;

    const next = defaults.map((_, i) =>
      i === index ? !current[i] : !!current[i]
    );

    update(type, {
      ...data[type],
      [key]: next
    });
  }

  function submitGuess() {
    const value = guess.trim().toUpperCase();

    if (value.length !== 5) {
      setGameMessage("Please enter a 5-letter word! 💗");
    } else if (value === secretWord) {
      setGameMessage("You got it! You're a word queen! 🎉");

      if (!data.wordWins.includes(todayKey())) {
        update("wordWins", [
          ...data.wordWins,
          todayKey()
        ]);
      }
    } else {
      setGameMessage(
        "Not quite! Try another 5-letter word. 🌷"
      );
    }

    setGuess("");
  }

  const todayMood = data.moods.find(
    m => m.date === todayKey()
  );

  const income = data.transactions
    .filter(t => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);

  const expenses = data.transactions
    .filter(t => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const completedTasks = data.tasks.filter(t => t.done).length;

  const morningDone = (
    data.morning[todayKey()] || []
  ).filter(Boolean).length;

  const nightDone = (
    data.night[todayKey()] || []
  ).filter(Boolean).length;

  const completedHabits = data.habits.filter(
    h => data.habitChecks[todayKey()]?.[h.id]
  ).length;

  function heading(description) {
    return (
      <div className="section-heading">
        <div>
          <h2>
            {active === "Dashboard" ? "Your daily glow" : active}
          </h2>
          <p>{description}</p>
        </div>
        <span className="date-pill">
          ♡ {new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric"
          })}
        </span>
      </div>
    );
  }

  function field(value, setter, placeholder, type = "text") {
    return (
      <input
        type={type}
        value={value}
        onChange={e => setter(e.target.value)}
        placeholder={placeholder}
      />
    );
  }

  function deleteButton(key, id) {
    return (
      <button
        className="delete-entry"
        onClick={() => removeItem(key, id)}
        aria-label="Delete"
      >
        <Trash2 size={16} />
      </button>
    );
  }

  function routineCard(title, subtitle, type, tasks, Icon) {
    const checks = data[type][todayKey()] || [];
    const count = checks.filter(Boolean).length;

    return (
      <div className="routine-card">
        <div className="routine-title">
          <div className={`round-icon ${type === "night" ? "night" : ""}`}>
            <Icon />
          </div>
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
        </div>

        {tasks.map((task, i) => (
          <label className="task" key={task}>
            <input
              type="checkbox"
              checked={!!checks[i]}
              onChange={() => toggleRoutine(type, i)}
            />
            <span>{task}</span>
          </label>
        ))}

        <div className="progress">
          <div style={{
            width: `${count / tasks.length * 100}%`
          }} />
        </div>

        <small>{count} of {tasks.length} completed</small>
      </div>
    );
  }

  function dashboard() {
    return (
      <>
        <section className="stats">
          <div className="stat-card">
            <div className="stat-icon pink"><Sparkles /></div>
            <span>Morning glow</span>
            <strong>{morningDone}/{morningDefaults.length} done</strong>
          </div>

          <div className="stat-card">
            <div className="stat-icon peach"><Heart /></div>
            <span>Today's mood</span>
            <strong>{todayMood?.mood || "Not set yet"}</strong>
          </div>

          <div className="stat-card">
            <div className="stat-icon lavender"><Target /></div>
            <span>Habits completed</span>
            <strong>{completedHabits}/{data.habits.length}</strong>
          </div>
        </section>

        <section className="routine-grid">
          {routineCard(
            "Morning glow",
            "Start your day with love ☀️",
            "morning",
            morningDefaults,
            Sun
          )}

          {routineCard(
            "Night glow",
            "End your day peacefully 🌙",
            "night",
            nightDefaults,
            Moon
          )}
        </section>

        <section className="quote-card">
          <Flower2 size={27} />
          <div>
            <h3>A reminder for today</h3>
            <p>
              "You don't have to be perfect to be beautiful.
              Just be yourself."
            </p>
          </div>
          <Heart className="quote-heart" fill="currentColor" />
        </section>

        <section className="quick-stats">
          <div>
            <strong>{completedTasks}</strong>
            <span>Planner tasks done</span>
          </div>
          <div>
            <strong>{data.diary.length}</strong>
            <span>Diary entries</span>
          </div>
          <div>
            <strong>
              {data.workouts.reduce(
                (s, w) => s + Number(w.minutes), 0
              )}
            </strong>
            <span>Workout minutes</span>
          </div>
        </section>
      </>
    );
  }

  function routinesPage() {
    return (
      <section className="routine-grid">
        {routineCard(
          "Morning glow",
          "A fresh start ☀️",
          "morning",
          morningDefaults,
          Sun
        )}
        {routineCard(
          "Night glow",
          "Time to unwind 🌙",
          "night",
          nightDefaults,
          Moon
        )}
      </section>
    );
  }

  function diaryPage() {
    return (
      <section className="feature-page">
        <div className="feature-card">
          <h3>♡ Dear Diary</h3>
          <p>Your thoughts, dreams and little memories belong here.</p>
          <textarea
            rows="7"
            value={diaryText}
            onChange={e => setDiaryText(e.target.value)}
            placeholder="Dear diary... How was your day? What made you smile?"
          />
          <button className="primary-btn" onClick={addDiary}>
            <Heart size={16} /> Save my entry
          </button>
        </div>

        <h3 className="subheading">Your previous entries ♡</h3>

        {data.diary.length ? (
          data.diary.map(entry => (
            <article className="entry-card" key={entry.id}>
              <div className="entry-top">
                <small>{entry.date}</small>
                {deleteButton("diary", entry.id)}
              </div>
              <p>{entry.text}</p>
            </article>
          ))
        ) : (
          <Empty text="Your diary is waiting for its first story 🌷" />
        )}
      </section>
    );
  }

  function plannerPage() {
    const tasks = data.tasks.filter(
      t => t.day === selectedDay
    );

    return (
      <section className="feature-page">
        <div className="feature-card">
          <h3>Plan your happy week! 🌸</h3>
          <p>
            {completedTasks} of {data.tasks.length} tasks completed this week
          </p>

          <div className="progress">
            <div style={{
              width: `${
                data.tasks.length
                  ? completedTasks / data.tasks.length * 100
                  : 0
              }%`
            }} />
          </div>

          <div className="day-list">
            {days.map(day => (
              <button
                key={day}
                className={`day-button ${
                  selectedDay === day ? "selected" : ""
                }`}
                onClick={() => setSelectedDay(day)}
              >
                {day.slice(0, 3)}
                <span>
                  {data.tasks.filter(t => t.day === day).length}
                </span>
              </button>
            ))}
          </div>

          <h3 className="subheading">
            {selectedDay}'s little plans
          </h3>

          <div className="add-row">
            {field(
              taskText,
              setTaskText,
              "What would you like to do?"
            )}
            <button className="primary-btn" onClick={addTask}>
              <Plus size={16} /> Add
            </button>
          </div>

          {tasks.length ? (
            tasks.map(task => (
              <div className="planner-task" key={task.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                  />
                  <span className={task.done ? "task-done" : ""}>
                    {task.text}
                  </span>
                </label>
                {deleteButton("tasks", task.id)}
              </div>
            ))
          ) : (
            <Empty text="No plans yet. Add a little task above! 🦋" />
          )}
        </div>
      </section>
    );
  }

  function moodPage() {
    return (
      <section className="feature-page">
        <div className="feature-card">
          <h3>How are you feeling today? ♡</h3>
          <p>Every feeling is welcome here.</p>

          <div className="mood-options">
            {moods.map(m => (
              <button
                key={m}
                onClick={() => addMood(m)}
                className={
                  todayMood?.mood === m ? "mood-selected" : ""
                }
              >
                {m}
              </button>
            ))}
          </div>

          <textarea
            rows="3"
            value={moodNote}
            onChange={e => setMoodNote(e.target.value)}
            placeholder="Add a little note about your day (optional)..."
          />

          <p className="muted">
            Tap a mood to save it. Your note will be saved with it.
          </p>
        </div>

        <h3 className="subheading">Your mood history</h3>

        {data.moods.length ? (
          data.moods.map(m => (
            <article className="entry-card mood-entry" key={m.id}>
              <strong>{m.mood}</strong>
              <div>
                <small>{m.date}</small>
                <p>{m.note || "No note added"}</p>
              </div>
            </article>
          ))
        ) : (
          <Empty text="Your mood story starts today 🌷" />
        )}
      </section>
    );
  }

  function habitPage() {
    return (
      <section className="feature-page">
        <div className="feature-card">
          <h3>Little habits, big glow ✨</h3>

          <div className="add-row">
            {field(
              habitText,
              setHabitText,
              "Add a habit, e.g. Read 10 minutes"
            )}
            <button className="primary-btn" onClick={addHabit}>
              <Plus size={16} /> Add
            </button>
          </div>

          <p className="muted">
            Today's progress: {completedHabits} of {data.habits.length}
          </p>

          {data.habits.map(h => (
            <div className="planner-task" key={h.id}>
              <label>
                <input
                  type="checkbox"
                  checked={!!data.habitChecks[todayKey()]?.[h.id]}
                  onChange={() => toggleHabit(h.id)}
                />
                <span>{h.name}</span>
              </label>
              {deleteButton("habits", h.id)}
            </div>
          ))}

          {!data.habits.length && (
            <Empty text="Add your first little habit 💗" />
          )}
        </div>
      </section>
    );
  }

  function budgetPage() {
    return (
      <section className="feature-page">
        <div className="budget-summary">
          <div>
            <span>Income</span>
            <strong>₹{income.toFixed(2)}</strong>
          </div>
          <div>
            <span>Expenses</span>
            <strong>₹{expenses.toFixed(2)}</strong>
          </div>
          <div>
            <span>Balance</span>
            <strong>₹{(income - expenses).toFixed(2)}</strong>
          </div>
        </div>

        <div className="feature-card">
          <h3>Add a transaction</h3>
          <div className="form-grid">
            {field(
              transaction.title,
              v => setTransaction(p => ({ ...p, title: v })),
              "Description"
            )}

            {field(
              transaction.amount,
              v => setTransaction(p => ({ ...p, amount: v })),
              "Amount in ₹",
              "number"
            )}

            <select
              value={transaction.type}
              onChange={e =>
                setTransaction(p => ({
                  ...p,
                  type: e.target.value
                }))
              }
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>

            <button className="primary-btn" onClick={addTransaction}>
              Add transaction
            </button>
          </div>
        </div>

        <h3 className="subheading">Recent transactions</h3>

        {data.transactions.length ? (
          data.transactions.map(t => (
            <article className="entry-card transaction" key={t.id}>
              <div>
                <strong>{t.title}</strong>
                <small>{t.date} · {t.type}</small>
              </div>

              <b className={
                t.type === "income" ? "positive" : "negative"
              }>
                {t.type === "income" ? "+" : "-"}₹
                {Number(t.amount).toFixed(2)}
              </b>

              {deleteButton("transactions", t.id)}
            </article>
          ))
        ) : (
          <Empty text="Your money tracker is waiting 🌷" />
        )}
      </section>
    );
  }

  function fitnessPage() {
    const minutes = data.workouts.reduce(
      (s, w) => s + Number(w.minutes), 0
    );

    return (
      <section className="feature-page">
        <div className="budget-summary">
          <div>
            <Droplets />
            <span>Water glasses today</span>
            <strong>{data.water}</strong>
            <button onClick={() => update("water", data.water + 1)}>
              + Add glass
            </button>
          </div>

          <div>
            <Dumbbell />
            <span>Total workout minutes</span>
            <strong>{minutes}</strong>
          </div>
        </div>

        <div className="feature-card">
          <h3>Log an activity</h3>
          <div className="add-row">
            {field(
              workout.title,
              v => setWorkout(p => ({ ...p, title: v })),
              "Activity, e.g. Walking"
            )}

            {field(
              workout.minutes,
              v => setWorkout(p => ({ ...p, minutes: v })),
              "Minutes",
              "number"
            )}

            <button className="primary-btn" onClick={addWorkout}>
              Save
            </button>
          </div>
        </div>

        <h3 className="subheading">Your activities</h3>

        {data.workouts.length ? (
          data.workouts.map(w => (
            <article className="entry-card transaction" key={w.id}>
              <div>
                <strong>{w.title}</strong>
                <small>{w.date}</small>
              </div>
              <b>{w.minutes} min</b>
              {deleteButton("workouts", w.id)}
            </article>
          ))
        ) : (
          <Empty text="Every little movement counts 💗" />
        )}
      </section>
    );
  }

  function birthdaysPage() {
    const upcoming = [...data.birthdays].sort(
      (a, b) => a.date.slice(5).localeCompare(b.date.slice(5))
    );

    return (
      <section className="feature-page">
        <div className="feature-card">
          <h3>Never miss a special day 🎂</h3>
          <div className="form-grid">
            {field(
              birthday.name,
              v => setBirthday(p => ({ ...p, name: v })),
              "Person's name"
            )}

            {field(
              birthday.date,
              v => setBirthday(p => ({ ...p, date: v })),
              "Birthday",
              "date"
            )}

            <button className="primary-btn" onClick={addBirthday}>
              Save birthday
            </button>
          </div>
        </div>

        <h3 className="subheading">Birthday list</h3>

        {upcoming.length ? (
          upcoming.map(b => (
            <article className="entry-card transaction" key={b.id}>
              <div>
                <strong>🎂 {b.name}</strong>
                <small>{b.date}</small>
              </div>
              {deleteButton("birthdays", b.id)}
            </article>
          ))
        ) : (
          <Empty text="Add your favourite people's birthdays 💕" />
        )}
      </section>
    );
  }

  function wishlistPage() {
    return (
      <section className="feature-page">
        <div className="feature-card">
          <h3>Your little dream list 🎀</h3>

          <div className="add-row">
            {field(
              wish,
              setWish,
              "Something you wish for..."
            )}
            <button className="primary-btn" onClick={addWish}>
              <Plus size={16} /> Add
            </button>
          </div>

          {data.wishlist.map(w => (
            <div className="planner-task" key={w.id}>
              <label>
                <input
                  type="checkbox"
                  checked={w.done}
                  onChange={() =>
                    update(
                      "wishlist",
                      data.wishlist.map(x =>
                        x.id === w.id
                          ? { ...x, done: !x.done }
                          : x
                      )
                    )
                  }
                />
                <span className={w.done ? "task-done" : ""}>
                  {w.text}
                </span>
              </label>
              {deleteButton("wishlist", w.id)}
            </div>
          ))}

          {!data.wishlist.length && (
            <Empty text="Dream big, lovely! ✨" />
          )}
        </div>
      </section>
    );
  }

  function wordGamePage() {
    return (
      <section className="feature-page">
        <div className="feature-card word-card">
          <div className="game-icon">🧩</div>
          <h3>Daily Glow Word</h3>
          <p>Guess today's 5-letter glow word!</p>

          <div className="word-hint">
            Hint: A word that describes your beautiful energy ✨
          </div>

          <div className="add-row">
            {field(
              guess,
              setGuess,
              "Enter a 5-letter word"
            )}
            <button className="primary-btn" onClick={submitGuess}>
              Guess
            </button>
          </div>

          {gameMessage && (
            <p className="game-message">{gameMessage}</p>
          )}

          <button
            className="secondary-btn"
            onClick={() => {
              setWordIndex(i => i + 1);
              setGameMessage("");
              setGuess("");
            }}
          >
            <RotateCcw size={15} /> New practice word
          </button>

          <p className="muted">
            Words solved: {data.wordWins.length}
          </p>
        </div>
      </section>
    );
  }

  const pages = {
    Dashboard: dashboard,
    "Glow Routines": routinesPage,
    "My Diary": diaryPage,
    Planner: plannerPage,
    "Mood Tracker": moodPage,
    "Habit Tracker": habitPage,
    "Budget Tracker": budgetPage,
    "Fitness Tracker": fitnessPage,
    Birthdays: birthdaysPage,
    Wishlist: wishlistPage,
    "Word Game": wordGamePage
  };

  const descriptions = {
    Dashboard: "Small steps make beautiful changes.",
    "Glow Routines": "A little care for yourself, every day.",
    "My Diary": "Your private corner for thoughts and memories.",
    Planner: "Make space for all the things that matter.",
    "Mood Tracker": "Check in with yourself. Every feeling matters.",
    "Habit Tracker": "Tiny habits make a lovely life.",
    "Budget Tracker": "Be kind to your future self and your wallet.",
    "Fitness Tracker": "Celebrate every little movement.",
    Birthdays: "Remember the people who make life special.",
    Wishlist: "Dream it, write it, work towards it.",
    "Word Game": "A little brain break with a little sparkle."
  };
    if (authLoading) {
    return (
      <div className="auth-loading">
        Loading your little world... 💗
      </div>
    );
  }

  // Show the password reset screen when the user opens the email link.
  if (isPasswordRecovery) {
    return (
      <Auth
        isPasswordRecovery={true}
        onRecoveryComplete={() => setIsPasswordRecovery(false)}
      />
    );
  }

  if (!session) {
    return <Auth />;
  }

  if (dataLoading || !dataReady) {
    return (
      <div className="auth-loading">
        Preparing your private diary... 🌷
        {saveMessage && <p>{saveMessage}</p>}
      </div>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Heart size={22} fill="white" />
          </div>
          <div>
            <h2>GirlsGlowDiary</h2>
            <span>your little happy place ♡</span>
          </div>
        </div>

        <p className="menu-label">YOUR SPACE</p>

        <nav>
          {menu.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${
                active === name ? "active" : ""
              }`}
              onClick={() => setActive(name)}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <Sparkles size={21} />
          <p>You are becoming the best version of yourself!</p>
          <span>Keep glowing, girl ♡</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <span>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric"
            })}
          </span>

          <div className="profile">
            <Heart size={17} />
            My little world

            <button
              onClick={handleLogout}
              title="Log out"
              style={{
                marginLeft: "12px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px"
              }}
            >
              <LogOut size={15} />
              Log out
            </button>
          </div>
        </header>

        {saveMessage && (
          <p style={{
            textAlign: "right",
            color: "#b45b83",
            fontSize: "12px",
            padding: "4px 15px"
          }}>
            {saveMessage}
          </p>
        )}

        <section className="welcome">
          <div>
            <span className="eyebrow">
              A LITTLE LOVE NOTE FOR YOU ✨
            </span>
            <h1>Hey, gorgeous! <span>♡</span></h1>
            <p>
              This is your space to grow, glow and become YOU.
            </p>
          </div>
          <div className="welcome-flower">🌷</div>
        </section>

        {heading(descriptions[active])}
        {pages[active]()}

        <footer>
          Made with 💗 by Nandini Shukla · GirlsGlowDiary
        </footer>
      </main>
    </div>
  );
}

function Empty({ text }) {
  return (
    <div className="empty-diary">
      <div className="empty-flower">🌷</div>
      <p>{text}</p>
    </div>
  );
}

export default App;