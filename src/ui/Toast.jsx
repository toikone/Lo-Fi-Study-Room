import { useEffect } from 'react'

// A short note at the bottom of the room when something new happens, gone by itself.
export default function Toast({ text, onDone }) {
  useEffect(() => {
    if (!text) return
    const id = setTimeout(() => onDone(), 5000)
    return () => clearTimeout(id)
  }, [text, onDone])
  return (
    <div className="toast-area" role="status" aria-live="polite">
      {text && <p key={text} className="toast">{text}</p>}
    </div>
  )
}
