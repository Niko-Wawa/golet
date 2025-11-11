'use client';

import { Card, CardContent } from '@/components/ui/card';
import ProfileNotification from '@/components/misc/ProfileNotification';
import HomeSearchWrapper from '@/components/HomeSearchWrapper';

export default function WelcomeCard() {
    return (
        <>
            <ProfileNotification />
            <div className="flex justify-center items-center min-h-screen">
                <Card className="w-[500px] max-w-[90vw]">
                    <CardContent className="p-6">
                        <div className="text-center mb-6">
                            <h1 className="text-2xl font-bold mb-2">Find Your Perfect Home</h1>
                            <p className="text-muted-foreground">
                                Search with natural language - just describe what you're looking for
                            </p>
                        </div>
                        
                        <HomeSearchWrapper />
                        
                        <div className="mt-4 text-xs text-muted-foreground text-center">
                            <p>💡 Try searching with natural language like:</p>
                            <p>"ensuite room with parking" • "cheap apartment in Cork" • "pet friendly under €800"</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
