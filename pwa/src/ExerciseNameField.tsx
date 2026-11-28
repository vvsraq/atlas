import { useState } from 'react'
import { searchExercises } from './exercises/library'

export function ExerciseNameField({ value, onChange }: {
  value: string
  onChange: (name: string) => void
}) {
  const [showSuggestions, setShowSuggestions] = useState(false)
  const suggestions = showSuggestions && value.trim() ? searchExercises(value).slice(0, 5) : []

  return (
    <div className="exercise-name-field" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false)
    }}>
      <label>
        Exercise
        <input
          value={value}
          autoComplete="off"
          maxLength={100}
          required
          onFocus={() => setShowSuggestions(true)}
          onChange={event => {
            onChange(event.target.value)
            setShowSuggestions(true)
          }}
          onKeyDown={event => {
            if (event.key === 'Escape' && suggestions.length) {
              event.preventDefault()
              setShowSuggestions(false)
            }
          }}
        />
      </label>
      {suggestions.length > 0 && (
        <ul className="exercise-suggestions" aria-label="Exercise suggestions">
          {suggestions.map(exercise => (
            <li key={exercise.name}>
              <button type="button" onPointerDown={event => event.preventDefault()} onClick={() => {
                onChange(exercise.name)
                setShowSuggestions(false)
              }}>
                {exercise.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
