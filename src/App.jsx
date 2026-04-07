import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createTodo,
  fetchTodos,
  removeTodo,
  updateTodo,
} from './api'

const SECTIONS = ['today', 'tomorrow', 'memo']

const SECTION_LABELS = {
  today: 'Today',
  tomorrow: 'Tomorrow',
  memo: 'Memo',
}

const COLOR_OPTIONS = [
  { color: '', bg: '#e0e0e0', label: '없음' },
  { color: '#f45c5c', bg: '#f45c5c', label: '빨강' },
  { color: '#4a8cf7', bg: '#4a8cf7', label: '파랑' },
  { color: '#f4b942', bg: '#f4b942', label: '노랑' },
  { color: '#4caf82', bg: '#4caf82', label: '초록' },
  { color: '#a87cf4', bg: '#a87cf4', label: '보라' },
]

function normalizeSection(s) {
  if (s == null) return 'today'
  const t = String(s).trim().toLowerCase()
  if (t === '') return 'today'
  return SECTIONS.includes(t) ? t : 'today'
}

function todoId(todo) {
  const v = todo._id ?? todo.id
  return v != null ? String(v) : ''
}

function TaskRow({ todo, section, onRowClick, onCheckClick }) {
  const id = todoId(todo)
  const color =
    todo.color != null && String(todo.color).trim() !== ''
      ? String(todo.color).trim()
      : ''
  const done = !!todo.completed

  const checkStyle =
    !done && color
      ? {
          border: `2.5px solid ${color}`,
          '--tag-color': color,
        }
      : undefined

  return (
    <li
      className={`task-item${done ? ' done' : ''}`}
      data-id={id}
      data-section={section}
      onClick={(e) => onRowClick(e, section, todo)}
    >
      <button
        type="button"
        className="task-check"
        {...(!done && color ? { 'data-tag-color': color } : {})}
        style={checkStyle}
        aria-label={done ? '완료 취소' : '완료'}
        onClick={(e) => {
          e.stopPropagation()
          onCheckClick(section, todo)
        }}
      />
      <div className="task-body" role="presentation">
        <span className="task-text">{todo.title}</span>
      </div>
      <div className="task-actions">
        <button type="button" className="btn-edit" title="수정" aria-label="수정">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        <button type="button" className="btn-delete" title="삭제" aria-label="삭제">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </li>
  )
}

function App() {
  const [todos, setTodos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [modalTitle, setModalTitle] = useState('')
  const [modalText, setModalText] = useState('')
  const [modalColor, setModalColor] = useState('')
  const editContextRef = useRef({ section: 'today', id: null })
  const modalInputRef = useRef(null)

  const load = useCallback(async () => {
    try {
      setError(null)
      const data = await fetchTodos()
      setTodos(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
      setTodos([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (modalOpen) {
      const t = setTimeout(() => modalInputRef.current?.focus(), 60)
      return () => clearTimeout(t)
    }
  }, [modalOpen])

  const bySection = (id) =>
    todos.filter((t) => normalizeSection(t.section) === id)

  const openModalAdd = (section) => {
    const sec = normalizeSection(section)
    editContextRef.current = { section: sec, id: null }
    setModalTitle(`Add to ${SECTION_LABELS[sec]}`)
    setModalText('')
    setModalColor('')
    setModalOpen(true)
  }

  const openModalEdit = (section, todo) => {
    const sec = normalizeSection(section)
    const id = todoId(todo)
    const c =
      todo.color != null && String(todo.color).trim() !== ''
        ? String(todo.color).trim()
        : ''
    editContextRef.current = { section: sec, id }
    setModalTitle(`Edit ${SECTION_LABELS[sec]}`)
    setModalText(todo.title ?? '')
    setModalColor(c)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    editContextRef.current = { section: 'today', id: null }
  }

  const saveModal = async () => {
    const text = modalText.trim()
    if (!text) {
      const el = modalInputRef.current
      if (el) {
        el.style.borderBottomColor = '#ff3b30'
        setTimeout(() => {
          el.style.borderBottomColor = ''
        }, 800)
      }
      modalInputRef.current?.focus()
      return
    }

    const { section: secRaw, id } = editContextRef.current
    const section = normalizeSection(secRaw)
    closeModal()

    if (id) {
      try {
        setError(null)
        await updateTodo(id, { title: text, color: modalColor })
        await load()
      } catch (e) {
        setError(e.message)
      }
    } else {
      try {
        setError(null)
        await createTodo({
          title: text,
          color: modalColor || '',
          section,
        })
        await load()
      } catch (e) {
        setError(e.message)
      }
    }
  }

  const toggleDone = async (todo) => {
    const id = todoId(todo)
    if (!id) return
    try {
      setError(null)
      await updateTodo(id, { completed: !todo.completed })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRowClick = async (e, section, todo) => {
    const id = todoId(todo)
    if (!id) return

    if (e.target.closest('.btn-edit')) {
      openModalEdit(section, todo)
      return
    }

    if (e.target.closest('.btn-delete')) {
      try {
        setError(null)
        await removeTodo(id)
        await load()
      } catch (err) {
        setError(err.message)
      }
      return
    }

    await toggleDone(todo)
  }

  const onOverlayClick = (e) => {
    if (e.target === e.currentTarget) closeModal()
  }

  if (loading) {
    return (
      <div className="app-wrapper">
        <div className="app">
          <p className="app-loading">불러오는 중…</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="app-wrapper">
        <div className="app">
          <header className="app-header">
            <h1 className="app-title">All Tasks</h1>
          </header>

          {error ? (
            <div className="app-error-banner" role="alert">
              {error}
            </div>
          ) : null}

          {SECTIONS.map((section) => (
            <section key={section} className="section" id={`section-${section}`}>
              <div className="section-header">
                <h2 className="section-title">{SECTION_LABELS[section]}</h2>
                <button
                  type="button"
                  className="btn-add"
                  data-section={section}
                  aria-label={`${SECTION_LABELS[section]} 항목 추가`}
                  onClick={() => openModalAdd(section)}
                >
                  +
                </button>
              </div>
              <ul className="task-list" id={`list-${section}`}>
                {bySection(section).length === 0 ? (
                  <li className="empty-state">항목이 없습니다</li>
                ) : (
                  bySection(section).map((todo) => (
                    <TaskRow
                      key={todoId(todo)}
                      todo={todo}
                      section={section}
                      onRowClick={handleRowClick}
                      onCheckClick={(_sec, t) => toggleDone(t)}
                    />
                  ))
                )}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <div
        className={`modal-overlay${modalOpen ? ' open' : ''}`}
        onClick={onOverlayClick}
        role="presentation"
      >
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitleEl">
          <div className="modal-header">
            <h3 className="modal-title" id="modalTitleEl">
              {modalTitle}
            </h3>
            <button type="button" className="modal-close" aria-label="닫기" onClick={closeModal}>
              ✕
            </button>
          </div>
          <div className="modal-body">
            <input
              ref={modalInputRef}
              type="text"
              className="modal-input"
              placeholder="할 일을 입력하세요..."
              maxLength={100}
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveModal()
                if (e.key === 'Escape') closeModal()
              }}
            />
            <div className="modal-color-row">
              <span className="modal-label">색상 태그</span>
              <div className="color-options">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.color || 'none'}
                    type="button"
                    className={`color-dot${modalColor === opt.color ? ' selected' : ''}`}
                    data-color={opt.color}
                    style={{ background: opt.bg }}
                    aria-label={opt.label}
                    onClick={() => setModalColor(opt.color)}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={closeModal}>
              취소
            </button>
            <button type="button" className="btn-save" onClick={saveModal}>
              저장
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export default App
