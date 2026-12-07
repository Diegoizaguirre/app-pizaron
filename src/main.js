import katex from 'katex'
import 'katex/dist/katex.min.css'
import './style.css'

const examples = [
  { label: 'Fracción', latex: String.raw`\frac{a}{b}` },
  { label: 'Raíz', latex: String.raw`\sqrt{x^2 + y^2}` },
  { label: 'Integral', latex: String.raw`\int_0^1 x^2\,dx = \frac{1}{3}` },
  { label: 'Matriz', latex: String.raw`\begin{pmatrix} a & b \\ c & d \end{pmatrix}` },
]

const storageKey = 'pizaron.latex.formulas'
const editor = document.querySelector('.editor')
const source = document.querySelector('#source')
const output = document.querySelector('#output')
const placeholder = document.querySelector('#preview-placeholder')
const formulaError = document.querySelector('#formula-error')
const status = document.querySelector('#status')
const save = document.querySelector('#save')
const saveLabel = document.querySelector('#save-label')
const saveIcon = document.querySelector('#save-icon')
const cancel = document.querySelector('#cancel')
const list = document.querySelector('#formulas')
const empty = document.querySelector('#empty')

let formulas = []
let editingId = null
let nextId = 0
let canSave = true

try {
  const records = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
  if (Array.isArray(records)) {
    formulas = records.filter(record => Number.isSafeInteger(record?.id) && typeof record.latex === 'string')
    nextId = formulas.reduce((max, record) => Math.max(max, record.id + 1), 0)
  }
} catch {
  status.textContent = 'No se pudieron cargar las fórmulas guardadas.'
}

function renderMath(latex, target, throwOnError) {
  katex.render(latex, target, { displayMode: true, throwOnError, maxExpand: 1000, maxSize: 20 })
}

function updatePreview() {
  const latex = source.value.trim()
  output.replaceChildren()
  formulaError.textContent = ''
  placeholder.hidden = Boolean(latex)
  canSave = false

  if (latex) {
    try {
      renderMath(latex, output, true)
      canSave = true
    } catch {
      formulaError.textContent = 'Revisa la sintaxis de la fórmula.'
    }
  }

  source.setAttribute('aria-invalid', String(Boolean(latex) && !canSave))
  save.disabled = !canSave
}

function saveFormulas(updated, message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated))
  } catch {
    status.textContent = 'No se pudo guardar el cambio en este navegador.'
    return false
  }

  formulas = updated
  renderFormulas()
  status.textContent = message
  return true
}

function setEditing(record) {
  editingId = record?.id ?? null
  saveLabel.textContent = record ? 'Guardar cambios' : 'Añadir al pizarrón'
  saveIcon.hidden = Boolean(record)
  cancel.hidden = !record
  source.value = record?.latex ?? ''
  updatePreview()
  source.focus()
}

function renderFormulas() {
  list.replaceChildren()
  empty.hidden = formulas.length > 0

  for (const record of formulas) {
    const card = document.createElement('li')
    card.className = 'formula-card'
    const math = document.createElement('div')
    math.className = 'math'
    renderMath(record.latex, math, false)

    const buttons = document.createElement('div')
    buttons.className = 'card-actions'
    const edit = document.createElement('button')
    edit.type = 'button'
    edit.textContent = 'Editar'
    edit.addEventListener('click', () => {
      setEditing(record)
      status.textContent = ''
    })

    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = 'Eliminar'
    remove.addEventListener('click', () => {
      const updated = formulas.filter(formula => formula.id !== record.id)
      if (saveFormulas(updated, 'Fórmula eliminada.')) {
        if (editingId === record.id) setEditing(null)
        else (list.querySelector('button') ?? source).focus()
      }
    })

    buttons.append(edit, remove)
    card.append(math, buttons)
    list.append(card)
  }
}

for (const example of examples) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = example.label
  button.addEventListener('click', () => {
    source.value = example.latex
    status.textContent = ''
    updatePreview()
    source.focus()
  })
  document.querySelector('#examples').append(button)
}

source.addEventListener('input', () => {
  status.textContent = ''
  updatePreview()
})
cancel.addEventListener('click', () => {
  status.textContent = ''
  setEditing(null)
})
editor.addEventListener('submit', event => {
  event.preventDefault()
  if (!canSave) return

  const latex = source.value.trim()
  const isNew = editingId === null
  const updated = isNew
    ? [...formulas, { id: nextId, latex }]
    : formulas.map(record => record.id === editingId ? { ...record, latex } : record)
  if (saveFormulas(updated, isNew ? 'Fórmula añadida.' : 'Fórmula actualizada.')) {
    if (isNew) nextId += 1
    setEditing(null)
  }
})

source.value = examples[2].latex
updatePreview()
renderFormulas()
