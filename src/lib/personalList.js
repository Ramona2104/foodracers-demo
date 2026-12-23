import { CONFIG } from '../config'

/**
 * Genera la lista personale a partire dalle 3 risposte.
 * Oggi usa solo template locali (nessuna chiamata AI).
 * È asincrona apposta: per collegarla a un'API basta sostituire il corpo
 * con una fetch che restituisce lo stesso formato.
 *
 * @param {{ won: string, problem: {id: string, label: string}, skill: {id: string, label: string} }} answers
 * @returns {Promise<{ items: Array<{text: string, state: 'done'|'next'|'almost', tag?: string}>, sentences: string[] }>}
 */
export async function generatePersonalList(answers) {
  const a = CONFIG.agent
  const won = tidy(answers.won) || CONFIG.thanks.defaultWon
  const problem = tidy(answers.problem?.label) || CONFIG.thanks.defaultProblem
  const skillAction = a.skillActions[answers.skill?.id] || a.skillActions.altro
  const skillPeople = a.skillPeople[answers.skill?.id] || a.skillPeople.altro

  const fill = (tpl) =>
    tpl
      .replaceAll('{won}', lowerFirst(won))
      .replaceAll('{problem}', problem)
      .replaceAll('{skill}', (answers.skill?.label || '').toLowerCase())
      .replaceAll('{skillAction}', skillAction)
      .replaceAll('{skillPeople}', skillPeople)

  return {
    items: [
      { text: won, state: 'done' },
      { text: problem, state: 'next', tag: a.tagNext },
      { text: a.polioItem, state: 'almost', tag: a.tagAlmost },
    ],
    sentences: a.sentenceTemplates.map(fill),
  }
}

function tidy(s) {
  const t = (s || '').trim().replace(/\s+/g, ' ')
  if (!t) return ''
  const capped = t.length > 40 ? `${t.slice(0, 38).trim()}…` : t
  return capped.charAt(0).toUpperCase() + capped.slice(1)
}

function lowerFirst(s) {
  // «La maturità» → «la maturità» dentro la frase (lascia stare sigle tipo «IULM»)
  if (/^[A-ZÀ-Ý]{2,}/.test(s)) return s
  return s.charAt(0).toLowerCase() + s.slice(1)
}
