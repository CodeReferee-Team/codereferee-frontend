import { Route, Routes } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useTheme } from '@/lib/useTheme'
import { cn } from '@/lib/utils'
import SubmitPage from '@/pages/SubmitPage'
import ValidationPage from '@/pages/ValidationPage'

export default function App() {
  const { pref, resolved, now, setPref } = useTheme()
  return (
    // 다크일 때만 코핏(네온) 스타일을 입힌다. 라이트는 원래의 하얀 화면 그대로다.
    <div className={cn('flex min-h-svh flex-col', resolved === 'dark' && 'gs-cockpit')}>
      <ThemeToggle pref={pref} now={now} onChange={setPref} />
      <Routes>
        <Route path="/" element={<SubmitPage />} />
        <Route path="/validations/:requestId" element={<ValidationPage />} />
      </Routes>
      <footer className="mt-auto border-t px-6 py-5 text-center text-sm text-muted-foreground">
        이용 중 문제가 있으면{' '}
        <a className="underline underline-offset-4 hover:text-foreground" href="mailto:jswun123@gmail.com">
          jswun123@gmail.com
        </a>
        으로 연락해 주세요.
      </footer>
    </div>
  )
}
