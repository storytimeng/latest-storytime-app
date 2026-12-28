"use client";

import { SponsoredCard } from "@/components/reusables/SponsoredCard";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Trash2,
  CheckCheck,
  Trophy,
  GraduationCap,
  Heart,
  MessageCircle,
  Handshake,
  Clock,
  PenTool,
  Megaphone,
  Bell,
} from "lucide-react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";
import { Button } from "@heroui/button";
import { Skeleton } from "@heroui/skeleton";
import { Magnetik_Medium, Magnetik_Regular } from "@/lib/font";
import { NotificationsListSkeleton } from "@/components/skeletons/AppSkeletons";
import {
  getNotificationPreview,
  isHtmlContent,
  sanitizeRichHtml,
} from "@/lib/sanitizeRichHtml";
import { useNotifications } from "@/src/hooks/useNotifications";
import { useOnlineStatus } from "@/src/hooks/useOnlineStatus";
import { cn } from "@/lib/utils";
import { rewriteForCapacitor } from "@/lib/linkRewrite";
import { PushNotificationPrompt } from "@/components/reusables/PushNotificationPrompt";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  updatedAt?: string;
  emailSentAt?: string;
  isRead: boolean;
}

const NotificationView = () => {
  const router = useRouter();
  const {
    notifications,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    unreadCount,
  } = useNotifications();
  const isOnline = useOnlineStatus();

  const [selectedNotification, setSelectedNotification] = useState<any | null>(
    null,
  );
  const meta = selectedNotification?.metadata;
  const link = meta?.deepLink;
  const destination = typeof link === "string" && /^\/(?![\/\\])[^\s\\]*$/.test(link)
    ? link
    : meta?.storyId ? "/story/" + encodeURIComponent(meta.storyId)
    : selectedNotification?.type === "reminder_write" ? "/pen"
    : selectedNotification?.type === "reminder_read" ? "/library"
    : meta?.certificateUrl ? "/profile?modal=certificate" : null;

  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleViewNotification = (notification: any) => {
    setSelectedNotification(notification);
    setIsModalOpen(true);

    if (!notification.isRead) {
      markAsRead(notification.id);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedNotification(null);
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case "achievement":
        return <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />;
      case "milestone":
        return <GraduationCap className="w-4 h-4 text-complimentary-colour" aria-hidden="true" />;
      case "story_like":
        return <Heart className="w-4 h-4 text-red-500" aria-hidden="true" />;
      case "story_comment":
        return <MessageCircle className="w-4 h-4 text-sky-600" aria-hidden="true" />;
      case "story_collaboration":
        return <Handshake className="w-4 h-4 text-emerald-600" aria-hidden="true" />;
      case "reminder_read":
        return <Clock className="w-4 h-4 text-complimentary-colour" aria-hidden="true" />;
      case "reminder_write":
        return <PenTool className="w-4 h-4 text-primary-colour" aria-hidden="true" />;
      case "admin_message":
      case "system":
        return <Megaphone className="w-4 h-4 text-complimentary-colour" aria-hidden="true" />;
      default:
        return <Bell className="w-4 h-4 text-primary-shade-4" aria-hidden="true" />;
    }
  };

  const stripLeadingEmojis = (text: string) => {
    const stripped = text
      .replace(
        /^(\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*\s*)+/u,
        "",
      )
      .trim();
    return stripped.length > 0 ? stripped : text;
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400)
      return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-accent-shade-1 max-w-[28rem] md:max-w-3xl lg:max-w-5xl xl:max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-20 md:pb-8">
      {/* Page Header */}
      <div className="flex items-center justify-between pt-4 mb-6">
        {/**
        <PageHeader
          title="Notifications"
          backLink="/home"
          className="mb-0 pt-0"
        />
        */}{" "}
        {unreadCount > 0 && (
          <Button
            size="sm"
            variant="flat"
            onPress={() => isOnline && markAllAsRead()}
            className={cn(
              "text-xs text-complimentary-colour bg-transparent",
              !isOnline && "opacity-50 cursor-not-allowed",
            )}
            disabled={!isOnline}
          >
            Mark all read
          </Button>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        <PushNotificationPrompt
          forceShow
          title="Enable push notifications"
          description="Receive instant alerts for story updates, comments, and daily reminders."
          className="mb-3"
        />
      <SponsoredCard placement="notifications" />
        {isLoading ? (
          <NotificationsListSkeleton count={5} />
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>No notifications yet</p>
          </div>
        ) : (
          notifications.map((notification: Notification) => (
            <div
              key={notification.id}
              className={cn(
                "p-4 transition-shadow duration-200 border rounded-xl hover:shadow-md relative overflow-hidden",
                notification.isRead
                  ? "bg-universal-white border-gray-100"
                  : "bg-blue-50/50 border-blue-100",
              )}
            >
              {!notification.isRead && (
                <div className="absolute top-4 right-4 w-2 h-2 bg-complimentary-colour rounded-full" />
              )}

              <div className="flex items-start gap-3">
                {/* Logo Icon */}
                <div className="flex-shrink-0 mt-0.5">
                  <div className="relative w-8 h-8 rounded-full bg-complimentary-colour/10 flex items-center justify-center">
                    {getIconForType(notification.type)}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {/* Title */}
                  <div className="flex items-center gap-2 pr-4">
                    <h3
                      className={`text-gray-900 text-base font-semibold ${Magnetik_Medium.className}`}
                    >
                      {stripLeadingEmojis(notification.title)}
                    </h3>
                  </div>

                  {/* Message */}
                  <p
                    className={`text-gray-600 text-[12px] mb-3 leading-relaxed line-clamp-2 ${Magnetik_Regular.className}`}
                  >
                    {getNotificationPreview(notification.message)}
                  </p>

                  {/* Divider */}
                  <div className="mb-3 border-b border-gray-100/50" />

                  {/* Timestamp and Actions */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-gray-500 text-[10px] ${Magnetik_Regular.className}`}
                    >
                      {formatTime(
                        notification.createdAt ||
                          notification.updatedAt ||
                          notification.emailSentAt ||
                          "",
                      )}
                    </span>

                    <div className="flex items-center gap-3">
                      <button
                        className={cn(
                          "text-gray-400 transition-colors",
                          isOnline
                            ? "hover:text-red-500"
                            : "opacity-30 cursor-not-allowed",
                        )}
                        disabled={!isOnline}
                        onClick={(e) => {
                          e.stopPropagation();
                          isOnline && deleteNotification(notification.id);
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        className="flex items-center gap-1 text-gray-900 transition-colors duration-200 hover:text-orange-500"
                        onClick={() => handleViewNotification(notification)}
                      >
                        <span
                          className={`text-[10px] font-medium ${Magnetik_Regular.className}`}
                        >
                          View
                        </span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Notification Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        size="lg"
        classNames={{
          backdrop: "bg-black/50",
          base: "bg-universal-white rounded-2xl m-4",
        }}
      >
        <ModalContent>
          <ModalHeader className="flex items-center justify-between p-6 pb-2">
            <div className="flex items-center gap-3">
              <div className="relative w-8 h-8 flex items-center justify-center text-2xl bg-accent-shade-1 rounded-full">
                {selectedNotification &&
                  getIconForType(selectedNotification.type)}
              </div>
              <div className="flex items-center gap-2">
                <h2
                  className={`text-lg text-primary-colour font-medium ${Magnetik_Medium.className}`}
                >
                  {selectedNotification
                    ? stripLeadingEmojis(selectedNotification.title)
                    : null}
                </h2>
              </div>
            </div>
          </ModalHeader>

          <ModalBody className="px-6 py-4">
            <div className="space-y-4">
              {/* Message */}
              {selectedNotification?.type === "admin_message" &&
              isHtmlContent(selectedNotification.message) ? (
                <div
                  className={`text-primary-shade-4 text-base leading-relaxed prose prose-sm max-w-none ${Magnetik_Regular.className}`}
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(selectedNotification.message),
                  }}
                />
              ) : (
                <p
                  className={`text-primary-shade-4 text-base leading-relaxed ${Magnetik_Regular.className}`}
                >
                  {selectedNotification?.message}
                </p>
              )}

              {/* Timestamp */}
              <div className="pt-2 border-t border-light-grey-2 flex justify-between items-center">
                <p
                  className={`text-primary-shade-4 text-sm ${Magnetik_Regular.className}`}
                >
                  {selectedNotification &&
                    new Date(selectedNotification.createdAt).toLocaleString()}
                </p>

                {selectedNotification?.isRead && (
                  <div className="flex items-center gap-1 text-green-600 text-xs">
                    <CheckCheck className="w-3 h-3" />
                    <span>Read</span>
                  </div>
                )}
              </div>
            </div>
          </ModalBody>

          <ModalFooter className="p-6 pt-2 flex justify-between">
            <Button
              variant="light"
              color="danger"
              onPress={() => {
                if (selectedNotification) {
                  deleteNotification(selectedNotification.id);
                  handleCloseModal();
                }
              }}
              className={`${Magnetik_Medium.className}`}
            >
              Delete
            </Button>
            <div className="flex items-center gap-2">
              {destination && (
                <Button
                  variant="bordered"
                  onPress={() => {
                    handleCloseModal();
                    router.push(rewriteForCapacitor(destination));
                  }}
                  className={`border-complimentary-colour text-complimentary-colour ${Magnetik_Medium.className}`}
                >
                  {selectedNotification?.type === "reminder_read"
                    ? "Continue reading"
                    : "Open"}
                </Button>
              )}
              <Button
                color="primary"
                onPress={handleCloseModal}
                className={`bg-complimentary-colour text-universal-white ${Magnetik_Medium.className}`}
              >
                Close
              </Button>
            </div>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default NotificationView;
