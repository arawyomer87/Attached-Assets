import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Trophy, CheckCircle2, AlertTriangle, ArrowRight, Award, Sparkles, Medal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getLatestReport, getStudentRank, ReportData } from "@/lib/store";
import { useLanguage } from "@/contexts/LanguageContext";
import { translate } from "@/lib/translations";

function RankDisplay({ rank, language }: { rank: number; language: "ar" | "en" }) {
  const tr = (key: string) => translate(key, language);
  if (rank === 1) {
    return (
      <div className="flex flex-col items-center gap-1">
        <Medal className="w-10 h-10 text-yellow-500 drop-shadow" />
        <span className="text-sm font-bold text-yellow-700">{tr("report.rank.first")}</span>
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="flex flex-col items-center gap-1">
        <Medal className="w-10 h-10 text-gray-400 drop-shadow" />
        <span className="text-sm font-bold text-gray-600">{tr("report.rank.second")}</span>
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="flex flex-col items-center gap-1">
        <Medal className="w-10 h-10 text-amber-700 drop-shadow" />
        <span className="text-sm font-bold text-amber-900">{tr("report.rank.third")}</span>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-4xl font-bold font-mono text-muted-foreground">#{rank}</span>
      <span className="text-sm text-muted-foreground">{tr("report.rank.on")}</span>
    </div>
  );
}

export default function ReportPage() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [rank, setRank] = useState<number>(0);
  const [, setLocation] = useLocation();
  const { language, isRTL } = useLanguage();
  const tr = (key: string) => translate(key, language);

  useEffect(() => {
    const data = getLatestReport();
    if (data) {
      setReport(data);
      const r = getStudentRank(data.studentName, data.masteryScore);
      setRank(r);
    } else {
      setLocation("/");
    }
  }, [setLocation]);

  if (!report) return null;

  const isExcellent = report.masteryScore >= 80;

  return (
    <div
      className="min-h-[100dvh] bg-gradient-to-b from-primary/10 via-background to-background p-4 flex items-center justify-center"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <Card className="w-full max-w-2xl shadow-xl border-primary/20 overflow-hidden">
        <div
          className={`h-32 ${isExcellent ? "bg-emerald-600" : "bg-primary"} flex items-center justify-center relative overflow-hidden`}
        >
          {isExcellent ? (
            <Trophy className="w-16 h-16 text-yellow-300 drop-shadow-md relative z-10" />
          ) : (
            <Award className="w-16 h-16 text-white drop-shadow-md relative z-10" />
          )}
        </div>

        <CardHeader className="text-center pb-2">
          <CardTitle className="text-3xl font-extrabold mb-2">
            {tr("report.welcome")} <span className="text-primary">{report.studentName}</span>!
          </CardTitle>
          <p className="text-lg text-muted-foreground">{tr("report.completed")}</p>
        </CardHeader>

        <CardContent className="space-y-8 p-8">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="stroke-muted fill-none"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className={`fill-none ${isExcellent ? "stroke-emerald-500" : "stroke-primary"} transition-all duration-1000 ease-out`}
                  strokeWidth="8"
                  strokeDasharray={`${(report.masteryScore / 100) * 251.2} 251.2`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold font-mono">{report.masteryScore}%</span>
                <span className="text-xs text-muted-foreground mt-1">{tr("report.mastery")}</span>
              </div>
            </div>

            {rank > 0 && (
              <div className="flex flex-col items-center gap-3 p-6 bg-muted/30 rounded-2xl border border-border min-w-[140px]">
                <RankDisplay rank={rank} language={language} />
                <Badge variant="outline" className="text-xs">
                  {tr("report.rank.inBoard")}
                </Badge>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-center">
              <div className="text-3xl font-bold text-emerald-600 mb-1 font-mono">
                {report.correctAnswers}{" "}
                <span className="text-lg text-emerald-400">/ {report.totalScenes}</span>
              </div>
              <div className="text-sm font-medium text-emerald-800">{tr("report.correctAnswers")}</div>
            </div>
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-center">
              <div className="text-3xl font-bold text-amber-600 mb-1 font-mono">
                {report.totalScenes - report.correctAnswers}
              </div>
              <div className="text-sm font-medium text-amber-800">{tr("report.correctivePaths")}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            {report.completedConcepts.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-bold flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="w-5 h-5" />
                  {tr("report.masteredConcepts")}
                </h4>
                <ul className="space-y-2">
                  {report.completedConcepts.map((c, i) => (
                    <li
                      key={i}
                      className="bg-emerald-50 text-emerald-800 px-3 py-2 rounded-lg text-sm flex items-start gap-2"
                    >
                      <Sparkles className="w-4 h-4 mt-0.5 text-emerald-500 shrink-0" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.weakConcepts.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-bold flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="w-5 h-5" />
                  {tr("report.needsReview")}
                </h4>
                <ul className="space-y-2">
                  {report.weakConcepts.map((c, i) => (
                    <li
                      key={i}
                      className="bg-amber-50 text-amber-800 px-3 py-2 rounded-lg text-sm flex items-start gap-2"
                    >
                      <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="bg-muted/50 p-6 flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/scoreboard" className="w-full sm:w-auto">
            <Button size="lg" className="w-full gap-2">
              <Trophy className="w-4 h-4" />
              {tr("report.viewScoreboard")}
            </Button>
          </Link>
          <Link href="/teacher" className="w-full sm:w-auto">
            <Button size="lg" variant="outline" className="w-full gap-2">
              <ArrowRight className="w-4 h-4" />
              {tr("report.backToTeacher")}
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
