import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, idOf, normalizeEvent, normalizeRegistration, unwrapList } from './api.js';
import { listUserIds } from './supabase.js';

const filters = ['All events', 'Tech & build', 'Music & arts', 'Sports & rec', 'Community'];
const iconFor = (category = '') => {
  const value = String(category).toLowerCase();
  if (/tech|robot|hack|science|build/.test(value)) return '✳';
  if (/music|art|film|design|culture/.test(value)) return '♫';
  if (/sport|rec|esport|fitness/.test(value)) return '↗';
  return '✿';
};
const categoryMatch = (event, filter) => {
  if (filter === 'All events') return true;
  const text = `${event.category} ${event.title}`.toLowerCase();
  if (filter === 'Tech & build') return /tech|robot|hack|science|build/.test(text);
  if (filter === 'Music & arts') return /music|art|film|design|culture/.test(text);
  if (filter === 'Sports & rec') return /sport|rec|esport|fitness/.test(text);
  return !/tech|robot|hack|science|build|music|art|film|design|culture|sport|rec|esport|fitness/.test(text);
};
const labelDate = (value) => {
  if (!value) return 'Date to be announced';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date);
};
const titleCase = (value) => String(value || 'Campus life').replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const registrationClosed = (status) => ['closed', 'cancelled', 'canceled', 'full', 'completed', 'ended'].includes(String(status || '').toLowerCase());
const readLocalId = () => { try { return localStorage.getItem('uloop-user-id') || ''; } catch { return ''; } };

function Glyph({ children, className = '' }) { return <span aria-hidden="true" className={`glyph ${className}`}>{children}</span>; }

function App() {
  const [view, setView] = useState('discover');
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [userId, setUserId] = useState(readLocalId);
  const [userPickerOpen, setUserPickerOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userIds, setUserIds] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState('');
  const [passesError, setPassesError] = useState('');
  const [passesLoading, setPassesLoading] = useState(true);
  const [filter, setFilter] = useState(filters[0]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [attendeesEvent, setAttendeesEvent] = useState('');
  const [attendees, setAttendees] = useState([]);
  const [attendeeError, setAttendeeError] = useState('');
  const [attendeeLoading, setAttendeeLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [busyEvent, setBusyEvent] = useState('');

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    setEventsError('');
    try {
      const result = await api.events();
      setEvents(unwrapList(result, ['events', 'items']).map(normalizeEvent).filter((event) => event.id));
    } catch (error) {
      setEvents([]);
      setEventsError(error.message);
    } finally { setLoadingEvents(false); }
  }, []);

  const loadRegistrations = useCallback(async (id) => {
    setPassesLoading(true);
    setPassesError('');
    try {
      const result = await api.registrations(id);
      setRegistrations(unwrapList(result, ['registrations', 'items']).map(normalizeRegistration));
    } catch (error) {
      setRegistrations([]);
      setPassesError(error.message);
    } finally { setPassesLoading(false); }
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);
  useEffect(() => {
    if (userId) loadRegistrations(userId);
    else { setRegistrations([]); setPassesError(''); setPassesLoading(false); }
  }, [loadRegistrations, userId]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleEvents = useMemo(() => events.filter((event) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || `${event.title} ${event.description} ${event.venue} ${event.category}`.toLowerCase().includes(query);
    return matchesSearch && categoryMatch(event, filter);
  }), [events, filter, search]);
  const registrationIds = useMemo(() => new Set(registrations.map((item) => String(item.eventId))), [registrations]);
  const totalAttendees = registrations.length;
  const openEvents = events.filter((event) => !registrationClosed(event.status)).length;
  const categories = useMemo(() => {
    const counts = new Map();
    events.forEach((event) => counts.set(titleCase(event.category), (counts.get(titleCase(event.category)) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [events]);
  const filteredUserIds = useMemo(() => userIds.filter((id) => id.toLowerCase().includes(userSearch.trim().toLowerCase())), [userIds, userSearch]);

  const openDetails = async (event) => {
    setSelected(normalizeEvent(event));
    setDetailLoading(true);
    try { setSelected(normalizeEvent(await api.event(idOf(event)))); }
    catch (error) { setToast(`Details could not load: ${error.message}`); }
    finally { setDetailLoading(false); }
  };

  const loadUserIds = async () => {
    setUsersLoading(true); setUsersError('');
    try { setUserIds(await listUserIds()); }
    catch (error) { setUserIds([]); setUsersError(error.message); }
    finally { setUsersLoading(false); }
  };

  const toggleUserPicker = () => {
    if (userPickerOpen) { setUserPickerOpen(false); return; }
    setUserPickerOpen(true); setUserSearch(''); loadUserIds();
  };

  const selectUserId = (value) => {
    setUserId(value);
    setUserPickerOpen(false);
    try { localStorage.setItem('uloop-user-id', value); } catch { /* storage is optional */ }
    setToast('Profile ID selected.');
  };

  const clearUserId = () => {
    setUserId(''); setUserPickerOpen(false);
    try { localStorage.removeItem('uloop-user-id'); } catch { /* storage is optional */ }
    setToast('Profile selection cleared.');
  };

  const registerFor = async (event) => {
    if (!userId.trim()) {
      setIdDraft(''); setEditingId(true);
      setToast('Add your profile ID first to register.');
      return;
    }
    const eventId = idOf(event);
    setBusyEvent(String(eventId));
    try {
      await api.register(userId.trim(), eventId);
      setToast('You’re on the list. Your registration is confirmed.');
      await loadRegistrations(userId);
    } catch (error) {
      if (/409|already|exist/i.test(error.message)) {
        setToast('You’re already registered for this event.');
        await loadRegistrations(userId);
      } else setToast(`Registration failed: ${error.message}`);
    } finally { setBusyEvent(''); }
  };

  const loadAttendees = async (event) => {
    const eventId = idOf(event);
    if (attendeesEvent === String(eventId)) { setAttendeesEvent(''); return; }
    setAttendeesEvent(String(eventId)); setAttendeeLoading(true); setAttendeeError(''); setAttendees([]);
    try {
      const result = await api.attendees(eventId);
      setAttendees(unwrapList(result, ['registrations', 'attendees', 'items']));
    } catch (error) { setAttendeeError(error.message); }
    finally { setAttendeeLoading(false); }
  };

  return <div className="app-shell">
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#top" onClick={() => setView('discover')} aria-label="U-Loop home"><span className="brand-mark">U</span><span>U-Loop</span></a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'discover' ? 'nav-link active' : 'nav-link'} onClick={() => setView('discover')}>Discover</button>
          <button className={view === 'organizer' ? 'nav-link active' : 'nav-link'} onClick={() => setView('organizer')}>Organizer studio</button>
          <button className={view === 'insights' ? 'nav-link active' : 'nav-link'} onClick={() => setView('insights')}>Campus pulse</button>
        </nav>
        <div className="profile-area profile-picker">
          <button className="profile-pill" aria-expanded={userPickerOpen} onClick={toggleUserPicker} title="Choose a profile ID from the database"><span className="online-dot"/><span className="profile-text">{userId || 'Choose profile ID'}</span><Glyph>⌄</Glyph></button>
          {userPickerOpen && <div className="user-menu"><div className="user-menu-heading"><div><span className="eyebrow-small">DATABASE PROFILES</span><strong>Choose your profile</strong></div><button className="icon-btn" aria-label="Close profile picker" onClick={() => setUserPickerOpen(false)}>×</button></div><label className="user-search"><Glyph>⌕</Glyph><span className="sr-only">Filter profile IDs</span><input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Filter IDs…" autoFocus/></label>{usersLoading ? <div className="user-menu-state"><span className="spinner"/> Loading profile IDs…</div> : usersError ? <div className="user-menu-error"><strong>Couldn’t load database profiles</strong><span>{usersError}</span><small>Check the Supabase connection and public read policy.</small><button onClick={loadUserIds}>Retry</button></div> : filteredUserIds.length ? <ul className="user-options">{filteredUserIds.map((id) => <li key={id}><button className={userId === id ? 'user-option selected' : 'user-option'} onClick={() => selectUserId(id)}><span className="user-option-icon">{id.slice(0, 1).toUpperCase()}</span><span className="user-option-id">{id}</span>{userId === id && <span className="user-check">✓</span>}</button></li>)}</ul> : <div className="user-menu-state">{userIds.length ? 'No IDs match that filter.' : 'No profile IDs found in the users table.'}</div>}{userId && <button className="clear-profile" onClick={clearUserId}>Clear selected profile</button>}</div>}
        </div>
      </div>
    </header>

    <main className="page" id="top">
      <div className="eyebrow"><span className="eyebrow-line"/> YOUR CAMPUS, IN THE LOOP <span className="live-mark"><i/> LIVE</span></div>
      {eventsError && <div className="service-alert" role="alert"><div><strong>Campus events are temporarily unavailable.</strong><span>{eventsError}</span><small>Connected service: {api.base}</small></div><button onClick={loadEvents}>Try again <Glyph>↻</Glyph></button></div>}

      {view === 'discover' && <>
        <section className="hero-layout">
          <div className="hero-card">
            <div className="hero-copy">
              <div className="kicker"><span className="spark">✳</span> A little more campus, every day</div>
              <h1>Make room for<br/><em>something new.</em></h1>
              <p>Find your people, follow your curiosity, and see what’s happening around campus.</p>
              <a href="#events" className="hero-cta" onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}>Explore events <span>↘</span></a>
              <div className="hero-foot"><span><b>{loadingEvents ? '—' : events.length.toString().padStart(2, '0')}</b> events to explore</span><span>made for campus life <span className="mini-heart">♥</span></span></div>
            </div>
            <div className="hero-art" aria-hidden="true"><div className="art-sun"/><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-ticket"><span className="ticket-top">YOUR NEXT YES</span><strong>meet<br/>me there.</strong><span className="ticket-spark">✳</span><div className="ticket-bottom"><span>U-LOOP</span><span>✳ ✳ ✳</span></div></div><span className="art-note note-a">meet new people</span><span className="art-note note-b">try something new →</span><span className="art-flower flower-a">✿</span><span className="art-flower flower-b">✳</span></div>
          </div>
          <aside className="passes-card" id="my-passes">
            <div className="card-topline"><span className="eyebrow-small">YOUR ACTIVITY</span><span className="pass-count">{registrations.length.toString().padStart(2, '0')}</span></div>
            <div className="passes-title"><h2>My passes</h2><span className="arrow-circle">↗</span></div>
            <p className="muted-copy">Your upcoming campus plans, all in one place.</p>
            <div className="passes-rule"/>
            {passesLoading ? <div className="small-loading"><span className="spinner"/> Checking registrations…</div> : passesError ? <div className="inline-error"><span>{passesError}</span><button onClick={() => loadRegistrations(userId)}>Retry</button></div> : registrations.length ? <div className="pass-list">{registrations.slice(0, 3).map((item, index) => <div className="pass-item" key={item.id || `${item.eventId}-${index}`}><div className={`pass-icon pass-${index % 3}`}>{iconFor(item.category || item.title)}</div><div className="pass-info"><strong>{item.title}</strong><span>{labelDate(item.date)}</span></div><Glyph className="pass-arrow">↗</Glyph></div>)}</div> : <div className="empty-passes"><span className="empty-mark">○</span><strong>No plans yet</strong><span>Find an event that feels like you.</span></div>}
            <a href="#events" className="text-link" onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}>Find your next plan <span>→</span></a>
          </aside>
        </section>

        <section className="events-section" id="events">
          <div className="section-heading"><div><div className="eyebrow-small">THE CAMPUS CALENDAR</div><h2>Happening <em>around you.</em></h2><p>Good things are closer than you think.</p></div><div className="section-count"><span>{loadingEvents ? '…' : visibleEvents.length.toString().padStart(2, '0')}</span><small>SHOWING</small></div></div>
          <div className="event-tools"><div className="filter-row">{filters.map((item) => <button key={item} className={`filter-chip ${filter === item ? 'selected' : ''}`} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="search-box"><Glyph>⌕</Glyph><span className="sr-only">Search events</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the calendar"/><kbd>⌘ K</kbd></label></div>
          {loadingEvents && !events.length ? <div className="loading-grid">{[0, 1, 2].map((item) => <div className="skeleton-card" key={item}><div/><span/><i/></div>)}</div> : visibleEvents.length ? <div className="event-grid">{visibleEvents.map((event, index) => <EventCard key={event.id} event={event} index={index} registered={registrationIds.has(String(event.id))} busy={busyEvent === String(event.id)} onDetails={openDetails} onRegister={registerFor}/>)}</div> : <div className="empty-state"><div className="empty-state-icon">✿</div><h3>{eventsError ? 'Waiting for the event service' : 'No events in this little corner'}</h3><p>{eventsError ? 'The service will fill this space when it is back online.' : 'Try a different filter or search for something else.'}</p>{eventsError && <button className="outline-button" onClick={loadEvents}>Refresh events</button>}</div>}
        </section>
      </>}

      {view === 'organizer' && <section className="workspace-view">
        <div className="workspace-heading"><div><div className="eyebrow-small">FOR THE PEOPLE WHO BRING US TOGETHER</div><h1>Organizer <em>studio.</em></h1><p>Keep an eye on your event roster and see who’s coming.</p></div><div className="workspace-stamp"><span>OPEN<br/>STUDIO</span><b>✳</b></div></div>
        <div className="organizer-banner"><div className="banner-icon">✳</div><div><strong>A good gathering starts with a good list.</strong><span>Choose an event to load its attendee list from the connected service.</span></div><span className="api-label">GET /api/events/{'{id}'}/registrations</span></div>
        <div className="organizer-grid"><div className="roster-panel"><div className="panel-heading"><div><span className="eyebrow-small">YOUR EVENT ROSTER</span><h2>Events to host</h2></div><span className="panel-count">{events.length.toString().padStart(2, '0')} EVENTS</span></div>{loadingEvents ? <div className="small-loading"><span className="spinner"/> Loading events…</div> : eventsError ? <p className="empty-inline">Events couldn’t load. <button className="text-button" onClick={loadEvents}>Try again</button></p> : events.length ? events.map((event, index) => <div className={`roster-row ${attendeesEvent === String(event.id) ? 'roster-active' : ''}`} key={event.id}><div className={`roster-symbol symbol-${index % 3}`}>{iconFor(event.category)}</div><div className="roster-name"><strong>{event.title}</strong><span>{labelDate(event.date)} · {event.venue}</span><small>ID · {event.id} <i>·</i> {titleCase(event.status)}</small></div><button className="roster-action" onClick={() => loadAttendees(event)}>{attendeesEvent === String(event.id) ? 'Hide list' : 'View attendees'} <span>↗</span></button>{attendeesEvent === String(event.id) && <div className="attendee-panel">{attendeeLoading ? <div className="small-loading"><span className="spinner"/> Loading attendees…</div> : attendeeError ? <p className="inline-error">Couldn’t load this roster: {attendeeError}</p> : attendees.length ? <ul>{attendees.map((attendee, attendeeIndex) => <li key={attendee.id || attendee.user_id || attendeeIndex}><span className="attendee-avatar">{String(attendee.name || attendee.email || attendee.user_id || 'A').slice(0, 1).toUpperCase()}</span><span>{attendee.name || attendee.email || attendee.user_id || `Attendee ${attendeeIndex + 1}`}</span><span className="attendee-status">REGISTERED</span></li>)}</ul> : <p>No registrations are listed for this event yet.</p>}</div>}</div>) : <div className="empty-inline">No events are available from the service yet.</div>}</div>
          <aside className="organizer-side"><div className="side-card plum-card"><span className="side-icon">✳</span><span className="eyebrow-small">A NOTE FROM U-LOOP</span><h3>More moments.<br/><em>Less admin.</em></h3><p>We’ll keep this space connected to the event data your service makes available.</p></div><div className="side-card endpoint-card"><span className="eyebrow-small">CONNECTED API</span><strong>{api.base.replace('https://', '')}</strong><span className="endpoint-method">GET <code>/api/events</code></span><span className="endpoint-method">GET <code>/api/events/:id/registrations</code></span><p>Event creation isn’t exposed by the listed API endpoints.</p></div></aside></div>
      </section>}

      {view === 'insights' && <section className="workspace-view">
        <div className="workspace-heading"><div><div className="eyebrow-small">A PULSE CHECK FOR CAMPUS LIFE</div><h1>Little moments, <em>big picture.</em></h1><p>Insights are built from the event and registration data available to this profile.</p></div><div className="workspace-stamp insights-stamp"><span>CAMPUS<br/>PULSE</span><b>↗</b></div></div>
        {eventsError && <div className="notice-card"><span>!</span><div><strong>Insights will appear when the event service responds.</strong><p>The connected API is currently returning an error, so these numbers aren’t available yet.</p></div></div>}
        <div className="metric-grid"><Metric label="Events on the calendar" value={events.length} note="From GET /api/events" icon="✳"/><Metric label="Open for sign-ups" value={openEvents} note="Based on event status" icon="↗"/><Metric label="Your registrations" value={totalAttendees} note="From GET /api/me/registrations" icon="♡"/></div>
        <div className="insights-grid"><div className="insight-panel"><div className="panel-heading"><div><span className="eyebrow-small">WHAT’S ON</span><h2>Event mix</h2></div><span className="panel-count">{events.length.toString().padStart(2, '0')} TOTAL</span></div>{categories.length ? categories.map(([name, count], index) => <div className="bar-row" key={name}><div className="bar-caption"><span>{name}</span><span>{count} {count === 1 ? 'event' : 'events'}</span></div><div className="bar-track"><div className={`bar-fill fill-${index}`} style={{ width: `${Math.max(8, count / Math.max(...categories.map((item) => item[1])) * 100)}%` }}/></div></div>) : <div className="empty-inline">No event categories to chart yet.</div>}</div><div className="insight-panel personal-panel"><span className="eyebrow-small">YOUR NEXT CHAPTER</span><h2>Make a little<br/><em>space for more.</em></h2><p>Every event starts with showing up. Find the next thing that sparks your curiosity.</p><button className="plum-button" onClick={() => setView('discover')}>Explore events <span>↗</span></button><div className="personal-orbit">✿</div></div></div>
      </section>}

      <footer className="footer"><a className="brand footer-brand" href="#top" onClick={() => setView('discover')}><span className="brand-mark">U</span><span>U-Loop</span></a><span>Campus feels better together <i>♥</i></span><span className="footer-api">CONNECTED TO {new URL(api.base).hostname.toUpperCase()}</span></footer>
    </main>

    {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close event details">×</button><div className="detail-art"><span>{iconFor(selected.category)}</span><span className="art-label">CAMPUS EVENT · {titleCase(selected.category)}</span></div><div className="detail-content"><div className="eyebrow-small">{detailLoading ? 'REFRESHING EVENT DETAILS…' : `EVENT · ${selected.id}`}</div><h2 id="detail-title">{selected.title}</h2><p className="detail-description">{selected.description || 'A chance to meet, make, and experience something new on campus.'}</p><div className="detail-facts"><div><span>WHEN</span><strong>{labelDate(selected.date)}</strong></div><div><span>WHERE</span><strong>{selected.venue}</strong></div><div><span>STATUS</span><strong>{titleCase(selected.status)}</strong></div><div><span>CAPACITY</span><strong>{selected.capacity ?? 'Not listed'}</strong></div></div><div className="detail-actions"><button className={registrationIds.has(String(selected.id)) ? 'registered-button' : 'plum-button'} disabled={busyEvent === String(selected.id) || registrationClosed(selected.status)} onClick={() => registerFor(selected)}>{registrationIds.has(String(selected.id)) ? 'You’re registered ✓' : busyEvent === String(selected.id) ? 'Saving…' : registrationClosed(selected.status) ? 'Registration closed' : 'Register for this event'} <span>↗</span></button><span className="api-label">GET /api/events/{'{id}'}</span></div></div></section></div>}
    {toast && <div className="toast" role="status"><span>✳</span>{toast}<button onClick={() => setToast('')} aria-label="Dismiss">×</button></div>}
  </div>;
}

function EventCard({ event, index, registered, busy, onDetails, onRegister }) {
  const closed = registrationClosed(event.status);
  return <article className={`event-card event-tone-${index % 4}`}>
    <div className="event-card-top"><span className="category-tag"><i>{iconFor(event.category)}</i>{titleCase(event.category)}</span><span className={`status-tag ${String(event.status).toLowerCase() === 'open' ? 'status-open' : ''}`}>{titleCase(event.status)}</span></div>
    <div className="event-illustration"><div className="illustration-orbit"/><span>{iconFor(event.category)}</span><small>{String(event.category).toUpperCase()}</small></div>
    <div className="event-card-copy"><span className="event-date">{labelDate(event.date)}</span><button className="event-title" onClick={() => onDetails(event)}>{event.title}</button><p>{event.description || 'A little something happening on campus. Open for details.'}</p><div className="event-place"><Glyph>⌖</Glyph>{event.venue}</div></div>
    <div className="event-card-bottom"><button className="details-link" onClick={() => onDetails(event)}>View event details <span>↗</span></button><button className={registered ? 'rsvp-btn registered-button' : 'rsvp-btn'} disabled={busy || registered || closed} onClick={() => onRegister(event)}>{registered ? 'Registered ✓' : busy ? 'Saving…' : closed ? 'Registration closed' : 'Join event'}</button></div>
  </article>;
}

function Metric({ label, value, note, icon }) {
  return <div className="metric-card"><span className="metric-icon">{icon}</span><span className="eyebrow-small">{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

export default App;
