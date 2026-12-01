import { BrowserRouter, NavLink, Routes, Route, Navigate } from "react-router-dom";
import { LayoutDashboard, Users, MessageSquare, CalendarDays, BarChart3, 
  Settings, Search, Bell, Plus, TrendingUp, Heart, Eye, Send, Menu, X, 
  RefreshCw, MessageCircle} from "lucide-react";
import AddAccount from "./pages/AddAccount";
        import "./App.css";
import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import {login, register, logout, getCurrentUser} from "./services/api";
import Composer from "./pages/Composer";


const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Accounts", icon: Users },
  { name: "Feed", icon: MessageSquare },
  { name: "Schedule", icon: CalendarDays },
  { name: "Analytics", icon: BarChart3 }
];

const accounts = [
  { name: "Instagram", username: "@nate.j", color: "#e879a8", followers: "2,450", posts: 84 },
  { name: "Facebook", username: "Nathanial Jarrett", color: "#6598e8", followers: "1,820", posts: 52 },
  { name: "Twitter / X", username: "@natejarrett", color: "#777777", followers: "960", posts: 126 }
];

const feedItems = [
  {
    platform: "Instagram",
    username: "@nate.j",
    time: "2 hours ago",
    text: "Finally finished my project for this week. Time to relax a little!",
    likes: 48,
    comments: 12
  },
  {
    platform: "Facebook",
    username: "Nathanial Jarrett",
    time: "Yesterday",
    text: "Had a great time hanging out with friends this weekend.",
    likes: 32,
    comments: 8
  },
  {
    platform: "Twitter / X",
    username: "@natejarrett",
    time: "Yesterday",
    text: "Working on some new ideas for my social media dashboard project.",
    likes: 19,
    comments: 4
  }
];

function Sidebar({ activePage, setActivePage, open, setOpen, onLogout }) {
  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand">
        <div className="brand-icon">S</div>
        <div>
          <h2>SocialHub</h2>
          <span>Social Media Dashboard</span>
        </div>
        <button className="close-menu" onClick={() => setOpen(false)}>
          <X size={20} />
        </button>
      </div>

      <p className="nav-label">MENU</p>

      <nav>
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "active" : ""}`}
              onClick={() => {
                setActivePage(item.name);
                setOpen(false);
              }}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="profile">
          <button className="logout-button" onClick={onLogout}>
              Sign Out
          </button>
          <div className="avatar">NJ</div>
          <div>
            <strong>Nathanial Jarrett</strong>
            <span>Student Account</span>
          </div>
        </div>
      </div>
    </aside>
  );
  
}

function Overview({ setActivePage }) {
  return (
    <>
      <div className="welcome">
        <div>
          <h2>Welcome back, Nathanial!</h2>
          <p>Here is what is happening with your social accounts.</p>
        </div>
        <button className="primary-button" onClick={() => setActivePage("Accounts")}>
          <Plus size={17} /> Add Account
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Followers</span>
          <h2>5,230</h2>
          <p className="positive"><TrendingUp size={15} /> 8.4% this month</p>
        </div>

        <div className="stat-card">
          <span>Total Posts</span>
          <h2>262</h2>
          <p className="positive"><TrendingUp size={15} /> 12 new this week</p>
        </div>

        <div className="stat-card">
          <span>Total Engagement</span>
          <h2>7.8%</h2>
          <p className="positive"><TrendingUp size={15} /> 2.1% this month</p>
        </div>

        <div className="stat-card">
          <span>Connected Accounts</span>
          <h2>3</h2>
          <p className="stat-note">Across 3 platforms</p>
        </div>
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Account Overview</h3>
              <p>Your connected social media accounts</p>
            </div>
            <button className="text-button" onClick={() => setActivePage("Accounts")}>
              View All
            </button>
          </div>

          {accounts.map((account) => (
            <div className="account-row" key={account.name}>
              <div className="platform-icon" style={{ background: account.color }}>
                {account.name.charAt(0)}
              </div>
              <div className="account-info">
                <strong>{account.name}</strong>
                <span>{account.username}</span>
              </div>
              <div className="account-followers">
                <strong>{account.followers}</strong>
                <span>Followers</span>
              </div>
              <span className="connected">Connected</span>
            </div>
          ))}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Activity</h3>
              <p>Your latest social updates</p>
            </div>
            <button className="text-button" onClick={() => setActivePage("Feed")}>
              View Feed
            </button>
          </div>

          {feedItems.slice(0, 2).map((item, index) => (
            <div className="activity-row" key={index}>
              <div className="activity-dot"></div>
              <div>
                <strong>{item.platform}</strong>
                <p>{item.text}</p>
                <span>{item.time}</span>
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Weekly Engagement</h3>
            <p>Example engagement data for this week</p>
          </div>
          <span className="chart-label">Last 7 days</span>
        </div>

        <div className="bar-chart">
          {[45, 65, 50, 82, 60, 95, 72].map((height, index) => (
            <div className="bar-column" key={index}>
              <div className="bar" style={{ height: `${height}%` }}></div>
              <span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Accounts() {
  const [showForm, setShowForm] = useState(false);
  const [myAccounts, setMyAccounts] = useState(accounts);

  function handleAddAccount(newAccount) {
    const platformColors = {
      Instagram: "#e879a8",
      Facebook: "#6598e8",
      X: "#777777",
    };

    const accountToAdd = {
      name: newAccount.platform,
      username: newAccount.username,
      color: platformColors[newAccount.platform] || "#777777",
      followers: newAccount.follower_count.toLocaleString(),
      posts: 0,
    };

    setMyAccounts((prev) => [...prev, accountToAdd]);
    setShowForm(false);
  }

  if (showForm) {
    return (
      <AddAccount
        onAdd={handleAddAccount}
        onCancel={() => setShowForm(false)}
      />
    );
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Connected Accounts</h3>
          <p>Manage your social media accounts in one place.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowForm(true)}
        >
          <Plus size={17} /> Add Account
        </button>
      </div>

      <div className="account-cards">
        {myAccounts.map((account, index) => (
          <div className="account-card" key={index}>
            <div
              className="platform-icon large"
              style={{ background: account.color }}
            >
              {account.name.charAt(0)}
            </div>

            <h3>{account.name}</h3>
            <p>{account.username}</p>

            <div className="account-card-stats">
              <div>
                <strong>{account.followers}</strong>
                <span>Followers</span>
              </div>

              <div>
                <strong>{account.posts}</strong>
                <span>Posts</span>
              </div>
            </div>

            <span className="connected">Connected</span>

            <button
              className="disconnect-button"
              onClick={() => {
                const confirmed = window.confirm(
                  `Disconnect ${account.username}?`
                );

                if (confirmed) {
                  setMyAccounts((prev) =>
                    prev.filter((_, i) => i !== index)
                  );
                }
              }}
            >
              Disconnect
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

function Feed() {
  const [filter, setFilter] = useState("All");

  const filteredItems =
    filter === "All"
      ? feedItems
      : feedItems.filter((item) => item.platform === filter);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Activity Feed</h3>
          <p>Recent posts from your social media accounts.</p>
        </div>

        <button
          className="secondary-button"
          onClick={() => setFilter("All")}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="feed-filters">
        {["All", "Instagram", "Facebook", "Twitter / X"].map((platform) => (
          <button
            key={platform}
            className={`feed-filter ${filter === platform ? "active" : ""}`}
            onClick={() => setFilter(platform)}
          >
            {platform}
          </button>
        ))}
      </div>

      {filteredItems.length === 0 ? (
        <p className="empty-feed">No posts found for this platform.</p>
      ) : (
        filteredItems.map((item, index) => (
          <div className="feed-card" key={index}>
            <div className="feed-top">
              <div className="avatar">
                {item.platform.charAt(0)}
              </div>

              <div>
                <strong>{item.username}</strong>
                <span>{item.platform} · {item.time}</span>
              </div>

              <span className="feed-platform-label">
                {item.platform}
              </span>
            </div>

            <p className="feed-text">{item.text}</p>

            <div className="feed-actions">
              <span>
                <Heart size={17} /> {item.likes} Likes
              </span>

              <span>
                <MessageCircle size={17} /> {item.comments} Comments
              </span>
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function Schedule() {
  const [showComposer, setShowComposer] = useState(false);

  const [scheduledPosts, setScheduledPosts] = useState([
    {
      id: 1,
      day: "18",
      month: "NOV",
      title: "New project update",
      platform: "Instagram",
      time: "10:00 AM",
    },
    {
      id: 2,
      day: "20",
      month: "NOV",
      title: "Weekend post",
      platform: "Facebook",
      time: "2:30 PM",
    },
    {
      id: 3,
      day: "22",
      month: "NOV",
      title: "Weekly update",
      platform: "Twitter / X",
      time: "5:00 PM",
    },
  ]);

  function handleSchedule(post) {
    const [year, month, day] = post.date.split("-");
    const dateObj = new Date(Number(year), Number(month) - 1, Number(day));

    const monthNames = [
      "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
      "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"
    ];

    const [hours, minutes] = post.time.split(":");
    const timeObj = new Date();
    timeObj.setHours(Number(hours), Number(minutes));

    const formattedTime = timeObj.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    const newPost = {
      id: Date.now(),
      day,
      month: monthNames[dateObj.getMonth()],
      title: post.text,
      platform: post.platform,
      time: formattedTime,
    };

    setScheduledPosts((prev) => [...prev, newPost]);
    setShowComposer(false);
  }

  if (showComposer) {
    return (
      <Composer
        onSchedule={handleSchedule}
        onCancel={() => setShowComposer(false)}
      />
    );
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Scheduled Posts</h3>
          <p>Keep track of posts you plan to publish.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowComposer(true)}
        >
          <Plus size={17} /> New Post
        </button>
      </div>

      {scheduledPosts.length === 0 ? (
        <p className="empty-feed">No scheduled posts yet.</p>
      ) : (
        scheduledPosts.map((post) => (
          <div className="schedule-row" key={post.id}>
            <div className="date-box">
              <strong>{post.day}</strong>
              <span>{post.month}</span>
            </div>

            <div className="schedule-info">
              <strong>{post.title}</strong>
              <span>{post.platform}</span>
            </div>

            <div className="schedule-time">
              <span>{post.time}</span>
              <small>Planned</small>
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function Analytics() {
  const platformData = [
    { name: "Instagram", amount: 85, followers: "2,450", engagement: "8.2%" },
    { name: "Facebook", amount: 62, followers: "1,820", engagement: "6.5%" },
    { name: "Twitter / X", amount: 45, followers: "960", engagement: "5.1%" },
  ];

  const weeklyData = [
    { day: "Mon", value: 45 },
    { day: "Tue", value: 65 },
    { day: "Wed", value: 50 },
    { day: "Thu", value: 82 },
    { day: "Fri", value: 60 },
    { day: "Sat", value: 95 },
    { day: "Sun", value: 72 },
  ];

  return (
    <div className="analytics-page">
      <section className="stats-grid analytics-stats">
        <div className="stat-card">
          <span>Total Reach</span>
          <h2>12.4K</h2>
          <p className="positive">+10.5% this month</p>
        </div>

        <div className="stat-card">
          <span>Total Likes</span>
          <h2>1,245</h2>
          <p className="positive">+6.2% this month</p>
        </div>

        <div className="stat-card">
          <span>Total Comments</span>
          <h2>386</h2>
          <p className="positive">+4.8% this month</p>
        </div>

        <div className="stat-card">
          <span>Engagement Rate</span>
          <h2>7.8%</h2>
          <p className="positive">+2.1% this month</p>
        </div>
      </section>

      <section className="panel analytics-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Weekly Engagement</h3>
            <p>Engagement activity during the last seven days.</p>
          </div>

          <span className="chart-label">Last 7 days</span>
        </div>

        <div className="bar-chart analytics-bar-chart">
          {weeklyData.map((item) => (
            <div className="bar-column" key={item.day}>
              <div
                className="bar"
                style={{ height: `${item.value}%` }}
                title={`${item.value}%`}
              ></div>

              <span>{item.day}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel platform-analytics">
        <div className="panel-heading">
          <div>
            <h3>Performance by Platform</h3>
            <p>Compare your social media platform performance.</p>
          </div>
        </div>

        {platformData.map((item) => (
          <div className="platform-analytics-card" key={item.name}>
            <div className="performance-label">
              <strong>{item.name}</strong>
              <span>{item.amount}%</span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${item.amount}%` }}
              ></div>
            </div>

            <div className="platform-detail-stats">
              <div>
                <span>Followers</span>
                <strong>{item.followers}</strong>
              </div>

              <div>
                <span>Engagement</span>
                <strong>{item.engagement}</strong>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}


function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authPage, setAuthPage] = useState("login");
  const [checkingUser, setCheckingUser] = useState(true);

  useEffect(() => {
    getCurrentUser()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingUser(false));
  }, []);

  async function handleLogin(email, password) {
    const data = await login(email, password);
    setUser(data.user);
  }

  async function handleRegister(name, email, password) {
    const data = await register(name, email, password);
    setUser(data.user);
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setUser(null);
      setActivePage("Overview");
      setAuthPage("login");
    }
  }

  function renderPage() {
    switch (activePage) {
      case "Accounts":
        return <Accounts />;
      case "Feed":
        return <Feed />;
      case "Schedule":
        return <Schedule />;
      case "Analytics":
        return <Analytics />;
      default:
        return <Overview setActivePage={setActivePage} />;
    }
  }

  if (checkingUser) {
    return <div className="auth-page">Loading SocialHub...</div>;
  }

  if (!user) {
    return authPage === "login" ? (
      <Login
        onLogin={handleLogin}
        onSwitchToRegister={() => setAuthPage("register")}
      />
    ) : (
      <Register
        onRegister={handleRegister}
        onSwitchToLogin={() => setAuthPage("login")}
      />
    );
  }

  return (
    <div className="app">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        open={menuOpen}
        setOpen={setMenuOpen}
        onLogout={handleLogout}
      />

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} />
          </button>

          <div>
            <h1>{activePage}</h1>
            <p>SocialHub / {activePage}</p>
          </div>

          <div className="topbar-right">
            <label className="search-box">
              <Search size={17} />
              <input placeholder="Search..." />
            </label>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>

            <div className="top-avatar">
              {user.name ? user.name.substring(0, 2).toUpperCase() : "NJ"}
            </div>
          </div>
        </header>

        <div className="page-content">
          {renderPage()}
          <footer>SocialHub · College Project · Phase 1</footer>
        </div>
      </main>
    </div>
  );
}

export default App;
