import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { ConfigurationCandidate } from '@/lib/configuration-candidates'

export function ConfigurationCandidatesCard({
  candidates,
  pending,
  onSelect,
}: {
  candidates: ConfigurationCandidate[]
  pending: boolean
  onSelect: (candidate: ConfigurationCandidate) => void
}) {
  if (!candidates.length) return null

  return (
    <Card className="border-amber-500/50">
      <CardHeader>
        <CardTitle>검증 대상 후보</CardTitle>
        <CardDescription>
          실행 가능한 서비스가 여러 개라 자동으로 하나를 확정하지 않았어요.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {candidates.map((candidate) => (
            <li
              key={`${candidate.service}:${candidate.buildContext ?? ''}`}
              className="rounded-lg border p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{candidate.service}</span>
                {candidate.recommended && <Badge variant="secondary">추천</Badge>}
                {candidate.selectable === false && <Badge variant="outline">선택 불가</Badge>}
              </div>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {candidate.buildContext ?? '.'}
                {candidate.dockerfile && ` · ${candidate.dockerfile}`}
                {!!candidate.ports?.length && ` · port ${candidate.ports.join(', ')}`}
                {candidate.healthPath && ` · ${candidate.healthPath}`}
              </p>
              {!!candidate.evidence?.length && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {candidate.evidence.join(' · ')}
                </p>
              )}
              <Button
                className="mt-3"
                size="sm"
                disabled={pending || candidate.selectable === false || candidate.ports?.length !== 1}
                onClick={() => onSelect(candidate)}
              >
                {pending ? '재검증 요청 중…' : '이 서비스로 재검증'}
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
