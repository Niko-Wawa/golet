#!/usr/bin/env python3
import re

# Read the file
with open('utils/supabase/api.ts', 'r') as f:
    content = f.read()

# The old code to replace
old_code = '''      // Use the server API endpoint instead of calling the database function directly
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId,
          notes
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create application');
      }

      const result = await response.json();
      console.log('API result:', result);

      return { success: true, applicationId: result.applicationId };'''

# The new code
new_code = '''      // Check if application already exists
      const { data: existing } = await supabase
        .from('applications')
        .select('id')
        .eq('listing_id', listingId)
        .eq('user_id', currentUser.id)
        .single();

      if (existing) {
        throw new Error('You have already applied to this listing');
      }

      // Get listing owner
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('user_id')
        .eq('id', listingId)
        .single();

      if (listingError || !listing) {
        throw new Error('Listing not found');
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
          user_id: currentUser.id,
          position,
          notes: notes,
          shared_documents: []
        })
        .select()
        .single();

      if (appError) {
        console.error('Error creating application:', appError);
        throw new Error(appError.message);
      }

      // Create chat room
      const { data: chatRoom, error: chatError } = await supabase
        .from('chat_rooms')
        .insert({
          application_id: application.id,
          owner_id: listing.user_id,
          applicant_id: currentUser.id
        })
        .select()
        .single();

      if (chatError) {
        console.error('Error creating chat room:', chatError);
        throw new Error(chatError.message);
      }

      console.log('Application created:', application.id, 'Chat room:', chatRoom.id);

      return { success: true, applicationId: application.id, chatRoomId: chatRoom.id };'''

# Replace
if old_code in content:
    content = content.replace(old_code, new_code)
    print("✓ Replacement successful")
else:
    print("✗ Old code not found - trying flexible match")
    # Try to find it with regex
    pattern = r"// Use the server API endpoint.*?return \{ success: true, applicationId: result\.applicationId \};"
    if re.search(pattern, content, re.DOTALL):
        content = re.sub(pattern, new_code, content, flags=re.DOTALL)
        print("✓ Replacement successful with regex")
    else:
        print("✗ Could not find the code to replace")
        exit(1)

# Write back
with open('utils/supabase/api.ts', 'w') as f:
    f.write(content)

print("File updated successfully!")
