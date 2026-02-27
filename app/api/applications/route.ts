import { createClient } from '@/utils/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { listingId, notes } = body;

    if (!listingId) {
      return NextResponse.json(
        { error: 'Listing ID is required' },
        { status: 400 }
      );
    }

    // Check if application already exists
    const { data: existing } = await supabase
      .from('applications')
      .select('id')
      .eq('listing_id', listingId)
      .eq('user_id', user.id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'You have already applied to this listing' },
        { status: 400 }
      );
    }

    // Get listing owner
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('user_id')
      .eq('id', listingId)
      .single();

    if (listingError || !listing) {
      return NextResponse.json(
        { error: 'Listing not found' },
        { status: 404 }
      );
    }

    // Get current max position for this listing
    const { data: maxPos } = await supabase
      .from('applications')
      .select('position')
      .eq('listing_id', listingId)
      .order('position', { ascending: false })
      .limit(1)
      .single();

    const position = (maxPos?.position || 0) + 1;

    // Create application - this will trigger the notification
    const { data: application, error: appError } = await supabase
      .from('applications')
      .insert({
        listing_id: listingId,
        user_id: user.id,
        position,
        notes: notes,
        shared_documents: []
      })
      .select()
      .single();

    if (appError) {
      console.error('Error creating application:', appError);
      return NextResponse.json(
        { error: appError.message },
        { status: 500 }
      );
    }

    // Create chat room
    const { data: chatRoom, error: chatError } = await supabase
      .from('chat_rooms')
      .insert({
        application_id: application.id,
        owner_id: listing.user_id,
        applicant_id: user.id
      })
      .select()
      .single();

    if (chatError) {
      console.error('Error creating chat room:', chatError);
      return NextResponse.json(
        { error: chatError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      applicationId: application.id,
      chatRoomId: chatRoom.id
    });
  } catch (error: any) {
    console.error('Error creating application:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create application' },
      { status: 500 }
    );
  }
}
