
import React, { useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabase'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameDay,
  parseISO,
  isWithinInterval
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  CalendarDays, ChartNoAxesCombined, Users, Plus, Search, Phone,
  Check, Pencil, Trash2, X, ChevronLeft, ChevronRight, Menu,
  Download, Wallet, Clock3, MapPin, BriefcaseBusiness,
  CircleDollarSign, TrendingUp, AlertCircle, CalendarCheck, Filter
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend
} from 'recharts'

const money = n =>
  Number(n || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })

const today = format(new Date(), 'yyyy-MM-dd')

const blank = {
  name: '',
  phone: '',
  service: '',
  location: '',
  price: '',
  date: today,
  time: '',
  paid: false,
  notes: ''
}

const demo = [
  {
    id: 'd1',
    name: 'Mariana Costa',
    phone: '31999998888',
    service: 'Atendimento completo',
    location: 'Centro',
    price: 180,
    date: today,
    time: '09:00',
    paid: true
  },
  {
    id: 'd2',
    name: 'Camila Oliveira',
    phone: '31988887777',
    service: 'Serviço express',
    location: 'São Pedro',
    price: 95,
    date: today,
    time: '11:30',
    paid: false
  },
  {
    id: 'd3',
    name: 'Juliana Alves',
    phone: '31977776666',
    service: 'Atendimento completo',
    location: 'Barra',
    price: 180,
    date: today,
    time: '14:00',
    paid: false
  }
]

function App() {
  const [items, setItems] = useState([])
  const [page, setPage] = useState('agenda')
  const [month, setMonth] = useState(new Date())
  const [selected, setSelected] = useState(today)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState('month')
  const [from, setFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [to, setTo] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))
  const [installPrompt, setInstallPrompt] = useState(null)
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [mobileMenu, setMobileMenu] = useState(false)

  // CORREÇÃO: troca de mês e seleção do primeiro dia
  function changeMonth(amount) {
    const nextMonth = addMonths(month, amount)

    setMonth(nextMonth)
    setSelected(format(startOfMonth(nextMonth), 'yyyy-MM-dd'))
  }

  useEffect(() => {
    const h = e => {
      e.preventDefault()
      setInstallPrompt(e)
    }

    window.addEventListener('beforeinstallprompt', h)

    return () => window.removeEventListener('beforeinstallprompt', h)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setItems(demo)
      setLoading(false)
      return
    }

    load()
  }, [])

  async function load() {
    setLoading(true)

    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('date')
      .order('time')

    if (error) {
      notify('Não foi possível carregar: ' + error.message)
      setItems([])
    } else {
      setItems(data || [])
    }

    setLoading(false)
  }

  function notify(t) {
    setToast(t)
    setTimeout(() => setToast(''), 3500)
  }

  async function save() {
    if (!form.name.trim() || !form.date) {
      notify('Informe pelo menos o nome e a data.')
      return
    }

    const payload = {
      name: form.name.trim(),
      phone: form.phone,
      service: form.service,
      location: form.location,
      price: Number(form.price) || 0,
      date: form.date,
      time: form.time || null,
      paid: Boolean(form.paid),
      notes: form.notes
    }

    if (!isSupabaseConfigured) {
      if (editing) {
        setItems(p =>
          p.map(x => x.id === editing.id ? { ...x, ...payload } : x)
        )
      } else {
        setItems(p => [
          ...p,
          { ...payload, id: crypto.randomUUID() }
        ])
      }
    } else {
      const result = editing
        ? await supabase.from('appointments').update(payload).eq('id', editing.id)
        : await supabase.from('appointments').insert(payload)

      if (result.error) {
        notify(result.error.message)
        return
      }

      await load()
    }

    setModal(false)
    setEditing(null)
    setForm(blank)
    notify('Atendimento salvo com sucesso.')
  }

  async function togglePaid(item) {
    if (!isSupabaseConfigured) {
      setItems(p =>
        p.map(x => x.id === item.id ? { ...x, paid: !x.paid } : x)
      )
    } else {
      const { error } = await supabase
        .from('appointments')
        .update({ paid: !item.paid })
        .eq('id', item.id)

      if (error) {
        notify(error.message)
        return
      }

      await load()
    }
  }

  async function remove(item) {
    if (!confirm(`Excluir o atendimento de ${item.name}?`)) return

    if (!isSupabaseConfigured) {
      setItems(p => p.filter(x => x.id !== item.id))
    } else {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', item.id)

      if (error) {
        notify(error.message)
        return
      }

      await load()
    }

    notify('Atendimento excluído.')
  }

  function openEdit(item) {
    setEditing(item)
    setForm({
      ...blank,
      ...item,
      price: String(item.price ?? '')
    })
    setModal(true)
  }

  function openNew() {
    setEditing(null)
    setForm({ ...blank, date: selected })
    setModal(true)
  }

  async function install() {
    if (!installPrompt) {
      notify('No iPhone, use Compartilhar > Adicionar à Tela de Início.')
      return
    }

    installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const dayItems = useMemo(
    () => items
      .filter(x => x.date === selected)
      .sort((a, b) => (a.time || '').localeCompare(b.time || '')),
    [items, selected]
  )

  const monthDays = eachDayOfInterval({
    start: startOfMonth(month),
    end: endOfMonth(month)
  })

  const range = useMemo(() => {
    if (period === 'month') {
      return {
        start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
        end: format(endOfMonth(new Date()), 'yyyy-MM-dd')
      }
    }

    if (period === 'previous') {
      const d = subMonths(new Date(), 1)

      return {
        start: format(startOfMonth(d), 'yyyy-MM-dd'),
        end: format(endOfMonth(d), 'yyyy-MM-dd')
      }
    }

    return { start: from, end: to }
  }, [period, from, to])

  const reportItems = items.filter(
    x => x.date >= range.start && x.date <= range.end
  )

  const total = reportItems.reduce(
    (s, x) => s + Number(x.price || 0),
    0
  )

  const received = reportItems
    .filter(x => x.paid)
    .reduce((s, x) => s + Number(x.price || 0), 0)

  const pending = total - received

  const grouped = Object.values(
    reportItems.reduce((a, x) => {
      const k = x.date

      a[k] ??= {
        day: format(parseISO(k), 'dd/MM'),
        recebido: 0,
        pendente: 0
      }

      a[k][x.paid ? 'recebido' : 'pendente'] += Number(x.price || 0)

      return a
    }, {})
  )

  const byService = Object.values(
    reportItems.reduce((a, x) => {
      const k = x.service || 'Não informado'

      a[k] ??= { name: k, value: 0 }
      a[k].value += Number(x.price || 0)

      return a
    }, {})
  ).sort((a, b) => b.value - a.value)

  const ranking = Object.values(
    reportItems.reduce((a, x) => {
      const k = x.name

      a[k] ??= { name: k, value: 0 }
      a[k].value += Number(x.price || 0)

      return a
    }, {})
  ).sort((a, b) => b.value - a.value).slice(0, 5)

  const locations = Object.values(
    reportItems.reduce((a, x) => {
      const k = x.location || 'Não informado'

      a[k] ??= { name: k, value: 0 }
      a[k].value++

      return a
    }, {})
  ).sort((a, b) => b.value - a.value).slice(0, 5)

  const filtered = dayItems.filter(
    x =>
      x.name.toLowerCase().includes(search.toLowerCase()) ||
      (x.service || '').toLowerCase().includes(search.toLowerCase())
  )

  const whatsapp = item => {
    const phone = (item.phone || '').replace(/\D/g, '')

    const msg = encodeURIComponent(
      `Olá, ${item.name}! Tudo bem? Estou entrando em contato sobre seu atendimento de ${format(parseISO(item.date), 'dd/MM/yyyy')}.`
    )

    if (!phone) {
      notify('Este cliente não possui telefone cadastrado.')
      return
    }

    window.open(`https://wa.me/55${phone}?text=${msg}`, '_blank')
  }

  const nav = (
    <>
      <button
        className={page === 'agenda' ? 'nav active' : 'nav'}
        onClick={() => {
          setPage('agenda')
          setMobileMenu(false)
        }}
      >
        <CalendarDays size={19} />
        Agenda
      </button>

      <button
        className={page === 'relatorio' ? 'nav active' : 'nav'}
        onClick={() => {
          setPage('relatorio')
          setMobileMenu(false)
        }}
      >
        <ChartNoAxesCombined size={19} />
        Relatório
      </button>
    </>
  )

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark logo-mark">
            <img src="/logo-jardinagem.png" alt="Logo Agenda Jardinagem" />
          </div>

          <div>
            <b>Agenda Jardinagem</b>
            <small>GESTÃO DE JARDINAGEM</small>
          </div>
        </div>

        <div className="side-label">MENU PRINCIPAL</div>

        {nav}

        <div className="side-bottom">
          <div className="secure-note">
            <div className="secure-icon">
              <Wallet size={18} />
            </div>

            <div>
              <b>Seu controle, simples.</b>
              <span>Agenda e financeiro em um só lugar.</span>
            </div>
          </div>

          <button className="install-side" onClick={install}>
            <Download size={17} />
            Instalar aplicativo
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            <Menu />
          </button>

          <div>
            <div className="eyebrow">PAINEL DE CONTROLE</div>
            <h1>
              {page === 'agenda' ? 'Agenda de clientes' : 'Relatório financeiro'}
            </h1>
          </div>

          <div className="top-actions">
            <span className="today-label">
              {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
            </span>

            <button className="install-btn" onClick={install}>
              <Download size={17} />
              <span>Instalar app</span>
            </button>
          </div>
        </header>

        {mobileMenu && (
          <div className="mobile-nav">
            {nav}

            <button className="nav" onClick={install}>
              <Download size={18} />
              Instalar aplicativo
            </button>
          </div>
        )}

        {!isSupabaseConfigured && (
          <div className="setup-banner">
            <AlertCircle size={18} />

            <div>
              <b>Modo de demonstração</b>
              <span>
                Configure o arquivo .env com as credenciais do Supabase para
                salvar seus dados na nuvem. Os exemplos atuais não são persistentes.
              </span>
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading">Carregando sua agenda...</div>
        ) : page === 'agenda' ? (
          <div className="content">
            <section className="calendar-card">
              <div className="section-head">
                <div>
                  <div className="eyebrow">VISÃO GERAL</div>
                  <h2>Calendário</h2>
                </div>

                <div className="month-control">
                  <button onClick={() => changeMonth(-1)}>
                    <ChevronLeft />
                  </button>

                  <b>{format(month, 'MMMM yyyy', { locale: ptBR })}</b>

                  <button onClick={() => changeMonth(1)}>
                    <ChevronRight />
                  </button>
                </div>
              </div>

              <div className="weekdays">
                {['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'].map(x => (
                  <span key={x}>{x}</span>
                ))}
              </div>

              <div className="calendar-grid">
                {/* CORREÇÃO: espaços conforme o dia da semana do primeiro dia */}
                {Array.from(
                  { length: startOfMonth(month).getDay() },
                  (_, i) => <div key={'empty' + i} />
                )}

                {monthDays.map(day => {
                  const key = format(day, 'yyyy-MM-dd')
                  const list = items.filter(x => x.date === key)
                  const allPaid = list.length > 0 && list.every(x => x.paid)
                  const hasPending = list.some(x => !x.paid)

                  return (
                    <button
                      key={key}
                      className={`calendar-day ${selected === key ? 'selected' : ''} ${isSameDay(day, new Date()) ? 'is-today' : ''}`}
                      onClick={() => setSelected(key)}
                    >
                      <span>{format(day, 'd')}</span>

                      {list.length > 0 && (
                        <i className={allPaid ? 'paid-dot' : hasPending ? 'pending-dot' : 'paid-dot'} />
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="calendar-legend">
                <span><i className="paid-dot" /> Todos pagos</span>
                <span><i className="pending-dot" /> Há pendências</span>
                <span><i className="empty-dot" /> Sem atendimento</span>
              </div>
            </section>

            <section className="day-section">
              <div className="section-head day-heading">
                <div>
                  <div className="eyebrow">AGENDA DO DIA</div>

                  <h2>
                    {format(parseISO(selected), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                  </h2>

                  <p>
                    {dayItems.length} {dayItems.length === 1 ? 'atendimento' : 'atendimentos'} agendados
                  </p>
                </div>

                <button className="primary-btn" onClick={openNew}>
                  <Plus size={18} />
                  Adicionar cliente
                </button>
              </div>

              <div className="search-box">
                <Search size={18} />

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar cliente ou serviço..."
                />
              </div>

              {filtered.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <CalendarDays size={26} />
                  </div>

                  <b>Nenhum atendimento por aqui</b>

                  <span>
                    Adicione um cliente para começar a organizar seu dia.
                  </span>

                  <button className="text-btn" onClick={openNew}>
                    Adicionar primeiro cliente
                  </button>
                </div>
              ) : (
                <div className="client-list">
                  {filtered.map(item => (
                    <article className="client-card" key={item.id}>
                      <div className="client-main">
                        <div className="avatar">
                          {item.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                        </div>

                        <div className="client-info">
                          <div className="client-title">
                            <b>{item.name}</b>

                            <span className={item.paid ? 'status paid' : 'status pending'}>
                              {item.paid ? 'Pago' : 'Pendente'}
                            </span>
                          </div>

                          <div className="client-meta">
                            {item.time && (
                              <span><Clock3 size={14} />{item.time}</span>
                            )}

                            {item.service && (
                              <span><BriefcaseBusiness size={14} />{item.service}</span>
                            )}

                            {item.location && (
                              <span><MapPin size={14} />{item.location}</span>
                            )}
                          </div>

                          {item.phone && (
                            <small className="phone-number">{item.phone}</small>
                          )}
                        </div>

                        <strong className="client-price">{money(item.price)}</strong>
                      </div>

                      <div className="client-actions">
                        <button className="action whatsapp" onClick={() => whatsapp(item)}>
                          <Phone size={15} />
                          Chamar no Zap
                        </button>

                        <button
                          className={item.paid ? 'action paid-action' : 'action mark-action'}
                          onClick={() => togglePaid(item)}
                        >
                          <Check size={15} />
                          {item.paid ? 'Desmarcar pago' : 'Marcar como pago'}
                        </button>

                        <button className="icon-action" title="Editar" onClick={() => openEdit(item)}>
                          <Pencil size={16} />
                        </button>

                        <button className="icon-action danger" title="Excluir" onClick={() => remove(item)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="content report-content">
            <section className="report-toolbar">
              <div>
                <div className="eyebrow">DESEMPENHO</div>
                <h2>Resumo financeiro</h2>
              </div>

              <div className="period-tools">
                <Filter size={17} />

                <select value={period} onChange={e => setPeriod(e.target.value)}>
                  <option value="month">Este mês</option>
                  <option value="previous">Mês anterior</option>
                  <option value="custom">Personalizado</option>
                </select>

                {period === 'custom' && (
                  <>
                    <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
                    <span>até</span>
                    <input type="date" value={to} onChange={e => setTo(e.target.value)} />
                  </>
                )}
              </div>
            </section>

            <div className="stats-grid">
              <Stat icon={<CircleDollarSign />} label="Total faturado" value={money(total)} tone="blue" />
              <Stat icon={<Wallet />} label="Recebido" value={money(received)} tone="green" />
              <Stat icon={<Clock3 />} label="A receber" value={money(pending)} tone="orange" />
              <Stat icon={<Users />} label="Atendimentos" value={reportItems.length} tone="purple" />
              <Stat icon={<TrendingUp />} label="Ticket médio" value={money(reportItems.length ? total / reportItems.length : 0)} tone="blue" />
            </div>

            <div className="report-grid">
              <section className="panel chart-panel">
                <div className="panel-head">
                  <div>
                    <h3>Faturamento no período</h3>
                    <p>Valores recebidos x pendentes</p>
                  </div>
                </div>

                {grouped.length ? (
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height={270}>
                      <BarChart data={grouped} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                        <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }} />
                        <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }} tickFormatter={v => `R$${v}`} />
                        <Tooltip formatter={v => money(v)} contentStyle={{ borderRadius: 12, border: '1px solid #edf0f5' }} />
                        <Legend />
                        <Bar dataKey="recebido" name="Recebido" fill="#19b88a" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="pendente" name="Pendente" fill="#f4a340" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="chart-empty">Sem dados para o período selecionado.</div>
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Pendências</h3>
                    <p>Atendimentos aguardando pagamento</p>
                  </div>

                  <span className="count-badge">
                    {reportItems.filter(x => !x.paid).length}
                  </span>
                </div>

                <div className="pending-list">
                  {reportItems
                    .filter(x => !x.paid)
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .slice(0, 6)
                    .map(x => (
                      <div className="pending-row" key={x.id}>
                        <div>
                          <b>{x.name}</b>
                          <small>{format(parseISO(x.date), 'dd/MM/yyyy')} · {x.service || 'Serviço'}</small>
                        </div>

                        <div className="pending-right">
                          <b>{money(x.price)}</b>
                          <button onClick={() => whatsapp(x)} title="Cobrar pelo WhatsApp">
                            <Phone size={15} />
                          </button>
                          <button onClick={() => togglePaid(x)} title="Marcar como pago">
                            <Check size={15} />
                          </button>
                        </div>
                      </div>
                    ))}

                  {!reportItems.some(x => !x.paid) && (
                    <div className="small-empty">Nenhuma pendência neste período.</div>
                  )}
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Faturamento por serviço</h3>
                    <p>Distribuição dos valores</p>
                  </div>
                </div>

                {byService.length ? (
                  byService.map(x => (
                    <div className="rank-row" key={x.name}>
                      <div className="rank-label">
                        <span>{x.name}</span>
                        <b>{money(x.value)}</b>
                      </div>

                      <div className="progress">
                        <i style={{ width: `${total ? x.value / total * 100 : 0}%` }} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="small-empty">Sem serviços registrados.</div>
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Clientes em destaque</h3>
                    <p>Quem mais gerou faturamento</p>
                  </div>
                </div>

                {ranking.length ? (
                  ranking.map((x, i) => (
                    <div className="leader-row" key={x.name}>
                      <span className="rank-number">{String(i + 1).padStart(2, '0')}</span>
                      <b>{x.name}</b>
                      <strong>{money(x.value)}</strong>
                    </div>
                  ))
                ) : (
                  <div className="small-empty">Sem clientes no período.</div>
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Localizações</h3>
                    <p>Atendimentos por região</p>
                  </div>
                </div>

                {locations.length ? (
                  locations.map((x, i) => (
                    <div className="leader-row" key={x.name}>
                      <span className="rank-number">{String(i + 1).padStart(2, '0')}</span>
                      <b>{x.name}</b>
                      <strong>{x.value} {x.value === 1 ? 'atendimento' : 'atendimentos'}</strong>
                    </div>
                  ))
                ) : (
                  <div className="small-empty">Sem localizações registradas.</div>
                )}
              </section>
            </div>
          </div>
        )}

        <footer>
          Agenda Jardinagem <span>·</span> Organização que acompanha seu ritmo.
        </footer>
      </main>

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal(false)
          }}
        >
          <div className="modal">
            <div className="modal-head">
              <div>
                <div className="eyebrow">{editing ? 'ATUALIZAÇÃO' : 'NOVO REGISTRO'}</div>
                <h2>{editing ? 'Editar atendimento' : 'Adicionar cliente'}</h2>
              </div>

              <button className="icon-action" onClick={() => setModal(false)}>
                <X />
              </button>
            </div>

            <div className="form-grid">
              <Field label="Nome do cliente *">
                <input autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Maria Silva" />
              </Field>

              <Field label="Telefone / WhatsApp">
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="(00) 00000-0000" />
              </Field>

              <Field label="Tipo de serviço">
                <input value={form.service} onChange={e => setForm({ ...form, service: e.target.value })} placeholder="Ex.: Atendimento completo" />
              </Field>

              <Field label="Localização">
                <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Bairro ou endereço" />
              </Field>

              <Field label="Valor (R$)">
                <input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0,00" />
              </Field>

              <Field label="Data *">
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </Field>

              <Field label="Horário (opcional)">
                <input type="time" value={form.time || ''} onChange={e => setForm({ ...form, time: e.target.value })} />
              </Field>

              <Field label="Pagamento">
                <select value={form.paid ? 'true' : 'false'} onChange={e => setForm({ ...form, paid: e.target.value === 'true' })}>
                  <option value="false">Pendente</option>
                  <option value="true">Pago</option>
                </select>
              </Field>

              <Field label="Observações" wide>
                <textarea rows="3" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Informações adicionais..." />
              </Field>
            </div>

            <div className="modal-actions">
              <button className="secondary-btn" onClick={() => setModal(false)}>
                Cancelar
              </button>

              <button className="primary-btn" onClick={save}>
                Salvar atendimento
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </div>
  )
}

function Stat({ icon, label, value, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div>
        <span>{label}</span>
        <b>{value}</b>
      </div>
    </div>
  )
}

function Field({ label, children, wide }) {
  return (
    <label className={`field ${wide ? 'wide' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  )
}

export default App
