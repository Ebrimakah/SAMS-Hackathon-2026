import useLanguage from './useLanguage'

function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <label className="language-switcher">
      <span>{t('Language')}</span>
      <select
        aria-label={t('Language')}
        value={language}
        onChange={event => setLanguage(event.target.value)}
      >
        <option value="en">English</option>
        <option value="az">Azərbaycan dili</option>
      </select>
    </label>
  )
}

export default LanguageSwitcher
