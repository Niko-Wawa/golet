/**
 * CHATS PAGE - Conversations List
 * 
 * PURPOSE: Displays all active chat conversations for the current user,
 * showing both conversations where they are the landlord (property owner)
 * and conversations where they are the tenant (applicant).
 * 
 * PERSONAL: I developed this page to provide a unified inbox for all
 * property-related conversations in my rental application.
 * 
 * AI SOURCE: ChatGPT assisted with the multi-step query logic to fetch
 * conversations from different perspectives (landlord vs tenant)
 * NOTES: I fully understood and adapted this to work with my database
 * structure of applications, listings, and chat_rooms tables.
 */

'use client'

// ORGANISATIONAL: React imports from framework
import { useEffect, useState } from 'react'
import Link from 'next/link'

// PERSONAL: My Supabase client and auth setup
import { createClient } from '@/utils/supabase/client'
import { useAuth } from '@/components/providers/AuthProvider'

// ORGANISATIONAL: UI components from shadcn/ui library
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MessageSquare, ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

/**
 * Data interfaces
 * PERSONAL: Defined based on my database schema
 */
interface ChatRoomData {
  id: string
  application_id: string
  owner_id: string
  applicant_id: string
  created_at: string
}

interface ApplicationData {
  id: string
  status: string
  user_id: string
  listing_id: string
}

/**
 * ChatsPage Component
 * PERSONAL: Main conversations list component I developed
 * 
 * FEATURES:
 * - Shows conversations from both landlord and tenant perspectives
 * - Displays property name, other party name, and application status
 * - Includes debug logging for troubleshooting
 * - Links to individual chat rooms
 */
export default function ChatsPage() {
  // PERSONAL: My auth context for current user
  const { user } = useAuth()
  
  // PERSONAL: State management for conversations list
  const [chatRooms, setChatRooms] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [debug, setDebug] = useState<string[]>([])

  /**
   * Debug logging helper
   * PERSONAL: I added this for troubleshooting conversation loading issues
   */
  const addDebug = (msg: string) => {
    console.log(msg)
    setDebug(prev => [...prev, msg])
  }

  /**
   * Load conversations on mount
   * PERSONAL: Effect to load all conversations when component mounts
   */
  useEffect(() => {
    if (!user) {
      addDebug('No user logged in')
      setLoading(false)
      return
    }

    loadChats()
  }, [user])

  /**
   * loadChats function
   * PERSONAL: I developed this complex multi-step query to fetch conversations
   * from both perspectives (as landlord and as tenant)
   * 
   * AI SOURCE: ChatGPT helped structure the multi-step query logic
   * ADAPTATION: I adapted it to my specific database schema with applications,
   * listings, chat_rooms, and profiles tables
   * 
   * PROCESS:
   * 1. Get applications where user is the applicant (tenant perspective)
   * 2. Get listings owned by user (landlord perspective)
   * 3. Get applications to those listings (landlord's incoming applications)
   * 4. Combine all application IDs
   * 5. Get chat rooms for those applications
   * 6. Enrich with property and user details
   */
  const loadChats = async () => {
    if (!user) return

    const supabase = createClient()
    addDebug(`Loading chats for user: ${user.id}`)

    try {
      // PERSONAL: Step 1 - Get my applications (where I'm the tenant)
      const { data: myApplications, error: appError } = await supabase
        .from('applications')
        .select('id, status, user_id, listing_id')
        .eq('user_id', user.id)

      addDebug(`My applications: ${myApplications?.length || 0}`)
      if (appError) addDebug(`App error: ${appError.message}`)

      // PERSONAL: Step 2 - Get my listings (where I'm the landlord)
      const { data: myListings, error: listError } = await supabase
        .from('listings')
        .select('id')
        .eq('user_id', user.id)

      addDebug(`My listings: ${myListings?.length || 0}`)
      if (listError) addDebug(`Listing error: ${listError.message}`)

      // PERSONAL: Step 3 - Get applications to my listings
      let applicationsToMyListings: any[] = []
      if (myListings && myListings.length > 0) {
        const listingIds = myListings.map(l => l.id)
        const { data: apps, error: apps2Error } = await supabase
          .from('applications')
          .select('id, status, user_id, listing_id')
          .in('listing_id', listingIds)

        applicationsToMyListings = apps || []
        addDebug(`Applications to my listings: ${applicationsToMyListings.length}`)
        if (apps2Error) addDebug(`Apps2 error: ${apps2Error.message}`)
      }

      // PERSONAL: Step 4 - Combine all application IDs from both perspectives
      const allApplicationIds = [
        ...(myApplications || []).map(a => a.id),
        ...applicationsToMyListings.map(a => a.id)
      ]
      addDebug(`Total application IDs: ${allApplicationIds.length}`)

      if (allApplicationIds.length === 0) {
        addDebug('No applications found')
        setLoading(false)
        return
      }

      // PERSONAL: Step 5 - Get chat rooms for these applications
      const { data: rooms, error: roomError } = await supabase
        .from('chat_rooms')
        .select('*')
        .in('application_id', allApplicationIds)

      addDebug(`Chat rooms found: ${rooms?.length || 0}`)
      if (roomError) addDebug(`Room error: ${roomError.message}`)

      // PERSONAL: Step 6 - Enrich each chat room with application and listing details
      // NOTES: This provides the property name and other party's name for display
      const enrichedRooms = await Promise.all((rooms || []).map(async (room) => {
        const { data: app } = await supabase
          .from('applications')
          .select(`
            id, status, user_id,
            listing:listings(id, title, user_id),
            applicant:profiles!applications_user_id_fkey(full_name)
          `)
          .eq('id', room.application_id)
          .single()

        // PERSONAL: Get landlord name separately
        let ownerName = 'Owner'
        if (app?.listing?.user_id) {
          const { data: owner } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', app.listing.user_id)
            .single()
          ownerName = owner?.full_name || 'Owner'
        }

        // PERSONAL: Determine if current user is owner or applicant
        const isOwner = room.owner_id === user.id
        return {
          ...room,
          application: app,
          otherPartyName: isOwner ? app?.applicant?.full_name : ownerName,
          propertyName: app?.listing?.title || 'Property',
          isOwner
        }
      }))

      addDebug(`Enriched rooms: ${enrichedRooms.length}`)
      setChatRooms(enrichedRooms)

    } catch (err: any) {
      addDebug(`Error: ${err.message}`)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // PERSONAL: Unauthenticated state UI
  if (!user) {
    return (
      <div className="container mx-auto p-4">
        <p>Please sign in to view conversations</p>
        <Link href="/auth/signin">
          <Button>Sign In</Button>
        </Link>
      </div>
    )
  }

  /**
   * Conversations List UI
   * PERSONAL: I designed this layout to show:
   * - Header with back button and conversation count
   * - Debug log for troubleshooting (can be removed in production)
   * - List of conversations with property name, other party, and status
   */
  return (
    <div className="container mx-auto p-4 max-w-4xl">
      {/* PERSONAL: Header section */}
      <div className="mb-6">
        <Link href="/dashboard">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Conversations</h1>
        <p className="text-gray-600">{chatRooms.length} conversation(s)</p>
      </div>

      {/* PERSONAL: Debug log for troubleshooting */}
      {/* NOTES: This helped me identify issues with conversation loading */}
      <Card className="mb-4 bg-yellow-50">
        <CardHeader>
          <CardTitle className="text-sm">Debug Log</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="text-xs whitespace-pre-wrap">
            {debug.join('\n')}
          </pre>
        </CardContent>
      </Card>

      {/* PERSONAL: Conversations list with different states */}
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p className="text-red-500">Error: {error}</p>
      ) : chatRooms.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>No conversations yet</p>
            <p className="text-sm text-gray-500 mt-2">
              Apply to a property to start chatting with landlords
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {chatRooms.map((room) => (
            <Link key={room.id} href={`/chat?id=${room.id}`}>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      {/* PERSONAL: Display other party's name */}
                      <p className="font-medium">{room.otherPartyName || 'Unknown'}</p>
                      {/* PERSONAL: Display property name */}
                      <p className="text-sm text-gray-600">{room.propertyName}</p>
                      {/* PERSONAL: Show user's role in this conversation */}
                      <p className="text-xs text-gray-400 mt-1">
                        {room.isOwner ? 'As Landlord' : 'As Applicant'}
                      </p>
                    </div>
                    {/* PERSONAL: Application status badge */}
                    <Badge variant={room.application?.status === 'accepted' ? 'default' : 'secondary'}>
                      {room.application?.status || 'pending'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
