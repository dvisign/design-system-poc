import { createRoot } from 'react-dom/client'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import { Button } from './Button'
import wireframes from '../wireframes.json'
import './page.css'

createRoot(document.getElementById('root')!).render(
  <main>
    {wireframes.map(({ title, description, button }) => {
      // JSON의 문자열을 검증하고 생략된 키는 그대로 유지한다.
      if ('leadingIcon' in button && button.leadingIcon !== 'plus') throw Error(title)
      const props = 'leadingIcon' in button
        ? { label: button.label, leadingIcon: button.leadingIcon as "plus" }
        : { label: button.label }
      return (
        <section key={title}>
          <h2>{title}</h2>
          <p>{description}</p>
          <Button {...props} />
        </section>
      )
    })}
    {(['light', 'dark'] as const).map(theme => (
      <section key={theme} data-theme={theme}>
        <h2>{theme === 'light' ? 'Light' : 'Dark'}</h2>
        {(['primary', 'neutral', 'success', 'danger'] as const).map(variant => (
          <Button key={variant} variant={variant} label={variant} leadingIcon="plus" />
        ))}
      </section>
    ))}
  </main>,
)
