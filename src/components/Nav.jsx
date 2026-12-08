import { Home, Receipt, History, Settings, User } from 'lucide-react';
const tabs = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'create', label: 'Create Bill', Icon: Receipt },
  { id: 'history', label: 'History', Icon: History },
  { id: 'settings', label: 'Settings', Icon: Settings },
];
export default function Nav({ active, go }) {
  return (
    <>
      <header className="top">
        <button className="logo" onClick={() => go('home')}><span className="mark"><Receipt size={18} /></span>SplitMate</button>
        <div><button className="icon" aria-label="Profile" onClick={() => go('settings')}><User size={20} /></button>
          <button className="icon" aria-label="Settings" onClick={() => go('settings')}><Settings size={20} /></button></div>
      </header>
      <nav className="nav" aria-label="Main">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} className={active === id ? 'on' : ''} onClick={() => go(id)}><Icon size={22} /><span>{label}</span></button>
        ))}
      </nav>
    </>
  );
}
