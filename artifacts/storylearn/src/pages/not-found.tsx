import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-lg border-border">
        <CardContent className="pt-8 pb-8 text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <AlertCircle className="h-14 w-14 text-destructive opacity-80" />
            <h1 className="text-4xl font-bold text-foreground font-mono">٤٠٤</h1>
            <h2 className="text-xl font-semibold text-foreground">الصفحة غير موجودة</h2>
          </div>
          <p className="text-muted-foreground text-sm">
            عذراً، لا يمكننا العثور على الصفحة التي تبحث عنها.
          </p>
          <Link href="/">
            <Button className="gap-2 w-full">
              <ArrowRight className="w-4 h-4" />
              العودة إلى الصفحة الرئيسية
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
