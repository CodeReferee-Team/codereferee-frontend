import { Link, useLocation, useNavigate, useParams } from 'react-router'
import '@/styles/cockpit.css'
import { LiveElapsed } from '@/components/LiveElapsed'
import { ConfigurationCandidatesCard } from '@/components/ConfigurationCandidatesCard'
import { QueuePosition } from '@/components/QueuePosition'
import { PipelineProgress } from '@/components/PipelineProgress'
import { ReportView } from '@/components/ReportView'
import { StatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError, chaosObserved, configurationIssue, infraError, isTerminal } from '@/lib/api'
import { describeStop, modeLabel } from '@/lib/chaos'
import {
  describeError,
  failureReason,
  formatServerTime,
} from '@/lib/format'
import { useSubmitValidation, useValidation } from '@/lib/queries'
import { REASON_LABEL } from '@/lib/reasons'
import { stepHintOverride } from '@/lib/stepper'
import { CHAOS_SKIPPED_HINT, STEP_HINT } from '@/lib/steps'
import {
  candidateValidationYaml,
  configurationCandidates,
  type ConfigurationCandidate,
} from '@/lib/configuration-candidates'

export default function ValidationPage() {
  const { requestId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { data, error, isPending } = useValidation(requestId)
  const resubmit = useSubmitValidation()
  const shouldEmailReport = location.state?.shouldEmailReport === true
  const chaosRan = chaosObserved(data?.aiReports)
  // 장애 주입 옵션을 넣어 제출했는가. 그러면 샌드박스 안에서 빌드와 장애 주입이 한 번에 진행된다.
  const chaosRequested = !!data?.chaosOptions?.mode
  const failure = data ? failureReason(data.errorMessage) : null
  // 사유 코드가 있으면 단계 문구보다 정확하다. 모르는 코드는 단계 문구로 돌아간다.
  const reasonCategory = data?.aiReports?.judge_report?.reason_category
  // ERROR면 Judge를 건너뛰어 judge_report가 비어 있다. 사유는 infra_error에만 있다.
  const infra = infraError(data?.aiReports)
  const configIssue = configurationIssue(data?.aiReports)
  const stop = describeStop(data?.aiReports?.metrics?.stopped_at, data?.aiReports?.metrics?.stopped_reason)
  const candidates = configurationCandidates(data?.aiReports?.configuration_candidates)
  const selectCandidate = (candidate: ConfigurationCandidate) => {
    if (!data?.repositoryUrl) return
    resubmit.mutate(
      {
        repository_url: data.repositoryUrl,
        branch: data.branch ?? undefined,
        commit_sha: data.commitSha ?? undefined,
        chaos_mode: data.chaosOptions?.mode ?? undefined,
        email: data.email ?? undefined,
        target_users: data.chaosOptions?.targetUsers ?? undefined,
        validation_yaml: candidateValidationYaml(candidate),
      },
      {
        onSuccess: ({ requestId: nextRequestId }) =>
          navigate(`/validations/${nextRequestId}`, {
            state: { shouldEmailReport: !!data.email },
          }),
      },
    )
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/" />}>
        ← 새 검증
      </Button>

      {shouldEmailReport && (
        <Alert>
          <AlertTitle>검증이 시작됐어요</AlertTitle>
          <AlertDescription>
            완료되면 입력한 이메일로 PDF 리포트를 보내드려요.
          </AlertDescription>
        </Alert>
      )}

      {isPending && <Skeleton className="h-40 w-full" />}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>
            {error instanceof ApiError && error.status === 404
              ? '존재하지 않는 검증 요청이에요'
              : '상태를 불러오지 못했어요'}
          </AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {data && (
        <>
          <Card className="relative overflow-hidden">
            {/* 진행 중에만: 카드 상단에 라이브 작업 표시(indeterminate 바). 종결되면 사라짐. */}
            {!isTerminal(data.currentAgent) && (
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-primary/10 motion-reduce:hidden"
              >
                <div className="h-full w-1/3 rounded-full bg-primary [animation:cr-indeterminate_1.4s_ease-in-out_infinite]" />
              </div>
            )}
            <CardContent className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {data.repositoryUrl ?? '(레포 정보 없음)'}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {data.branch ?? 'default'}
                    {data.commitSha && ` @ ${data.commitSha.slice(0, 8)}`}
                  </p>
                </div>
                <StatusBadge step={data.currentAgent} chaosRequested={chaosRequested} />
              </div>

              <PipelineProgress
                current={data.currentAgent}
                iterationCount={data.iterationCount}
                chaosRequested={chaosRequested}
                chaosObserved={chaosRan}
              />

              <p className="text-sm text-muted-foreground">
                {configIssue || (reasonCategory && REASON_LABEL[reasonCategory]) ||
                  (infra && REASON_LABEL[infra]) ||
                  stepHintOverride(data.currentAgent, chaosRequested) ||
                  STEP_HINT[data.currentAgent]}
              </p>
              {isTerminal(data.currentAgent) && !chaosRan && (
                <p className="text-sm text-muted-foreground">
                  {CHAOS_SKIPPED_HINT}
                </p>
              )}
              <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                <div className="flex gap-1.5">
                  <dt>카오스</dt>
                  <dd className="text-foreground">
                    {modeLabel(data.chaosOptions?.mode)}
                    {data.chaosOptions?.deploymentProfile && (
                      <span className="ml-1 font-mono text-muted-foreground">
                        ({data.chaosOptions.deploymentProfile})
                      </span>
                    )}
                  </dd>
                </div>
                <LiveElapsed
                  createdAt={data.createdAt}
                  updatedAt={data.updatedAt}
                  terminal={isTerminal(data.currentAgent)}
                  queued={data.currentAgent === 'QUEUED'}
                />
                <QueuePosition queuedAhead={data.queuedAhead} />
              </dl>
              <p className="font-mono text-xs text-muted-foreground">
                {data.taskId} · 갱신 {formatServerTime(data.updatedAt)}
                {!isTerminal(data.currentAgent) && ' · 2초마다 갱신 중'}
              </p>
            </CardContent>
          </Card>

          {data.currentAgent === 'ERROR' &&
            (reasonCategory === 'verification_environment_unsupported' ? (
              <Alert className="border-amber-500/50">
                <AlertTitle>판정 불가 (검증 환경 한계)</AlertTitle>
                <AlertDescription>
                  레포 코드 문제가 아니라, 샌드박스가 이 레포의 테스트를 실행할 환경을
                  갖추지 못해 검증하지 못했어요. (예: 테스트 의존성 미설치)
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="border-amber-500/50">
                <AlertTitle>{configIssue ? '판정 불가 (설정 확인 필요)' : '판정 불가 (인프라 오류)'}</AlertTitle>
                <AlertDescription>
                  {configIssue || describeError(
                    data.errorMessage,
                    data.aiReports?.metrics?.infra_error,
                  )}
                  {stop && <span className="mt-1 block">{stop}</span>}
                </AlertDescription>
              </Alert>
            ))}
          {data.currentAgent === 'FAILED' && failure && (
            <Alert variant="destructive">
              <AlertTitle>실패 사유</AlertTitle>
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}

          {resubmit.error && (
            <Alert variant="destructive">
              <AlertTitle>재검증 요청에 실패했어요</AlertTitle>
              <AlertDescription>{resubmit.error.message}</AlertDescription>
            </Alert>
          )}
          <ConfigurationCandidatesCard
            candidates={candidates}
            pending={resubmit.isPending}
            onSelect={selectCandidate}
          />

          {data.aiReports && <ReportView reports={data.aiReports} />}
        </>
      )}
    </main>
  )
}
