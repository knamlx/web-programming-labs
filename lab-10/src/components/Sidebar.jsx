export default function Sidebar({active, onChange}) {
  return (
    <aside className="sidebar">
      <a className="logo" href="#" onClick={event => {
        event.preventDefault();
        onChange('События');
      }}>EventHub<span>Городская афиша</span></a>
      <nav aria-label="Разделы">
        {['События', 'Календарь', 'Мои события'].map(section => (
          <button key={section} className={active === section ? 'active' : ''}
            aria-current={active === section ? 'page' : undefined}
            onClick={() => onChange(section)}>{section}</button>
        ))}
      </nav>
    </aside>
  );
}
