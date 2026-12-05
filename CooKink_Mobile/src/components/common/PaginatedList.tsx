import React from 'react';
import { 
  FlatList, 
  FlatListProps, 
  View, 
  Text, 
  ActivityIndicator, 
  RefreshControl,
  TouchableOpacity
} from 'react-native';

export interface PaginatedListProps<ItemT> extends Omit<FlatListProps<ItemT>, 'data' | 'refreshing'> {
  data: ItemT[];
  loading?: boolean;
  refreshing?: boolean;
  loadingMore?: boolean;
  error?: string | null;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onRefreshList?: () => void;
  emptyTitle?: string;
  emptyMessage?: string;
  EmptyIcon?: React.ReactNode;
  ErrorIcon?: React.ReactNode;
  loadingColor?: string;
  mode?: 'auto' | 'manual';
  manualLoadText?: string;
  innerRef?: React.Ref<FlatList<ItemT>>;
}

export function PaginatedList<ItemT>({
  data,
  loading = false,
  refreshing = false,
  loadingMore = false,
  error = null,
  hasMore = false,
  onLoadMore,
  onRefreshList,
  onRefresh, // Intercept standard FlatList prop if passed accidentally
  emptyTitle = 'Không có dữ liệu',
  emptyMessage = 'Hiện tại chưa có dữ liệu nào.',
  EmptyIcon,
  ErrorIcon,
  loadingColor = '#7C5CFF',
  mode = 'auto',
  manualLoadText = 'Xem thêm',
  innerRef,
  ListEmptyComponent,
  ListFooterComponent,
  ...flatListProps
}: PaginatedListProps<ItemT>) {
  
  const handleRefresh = onRefreshList || onRefresh;

  const renderEmptyState = () => {
    if (loading && data.length === 0) {
      return (
        <View className="flex-1 justify-center items-center py-20">
          <ActivityIndicator size="large" color={loadingColor} />
          <Text className="text-gray-500 mt-4 font-medium">Đang tải...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View className="flex-1 justify-center items-center py-20 px-6">
          {ErrorIcon}
          <Text className="text-xl font-bold text-gray-800 text-center mb-2 mt-4">
            Đã có lỗi xảy ra
          </Text>
          <Text className="text-gray-500 text-center">{error}</Text>
          {handleRefresh && (
            <TouchableOpacity 
              onPress={handleRefresh}
              className="mt-6 bg-gray-100 px-6 py-2.5 rounded-full"
            >
              <Text className="text-gray-700 font-medium">Thử lại</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (ListEmptyComponent) {
      return <>{ListEmptyComponent}</>;
    }

    return (
      <View className="flex-1 justify-center items-center py-20 px-6">
        {EmptyIcon}
        <Text className="text-xl font-bold text-gray-800 text-center mb-2 mt-4">
          {emptyTitle}
        </Text>
        <Text className="text-gray-500 text-center leading-relaxed">
          {emptyMessage}
        </Text>
      </View>
    );
  };

  const renderFooterState = () => {
    if (ListFooterComponent) return <>{ListFooterComponent}</>;

    if (loadingMore) {
      return (
        <View className="py-6 justify-center items-center w-full">
          <ActivityIndicator size="small" color={loadingColor} />
        </View>
      );
    }

    if (mode === 'manual' && hasMore && data.length > 0) {
      return (
        <View className="py-6 justify-center items-center w-full">
          <TouchableOpacity 
            onPress={onLoadMore}
            className="bg-gray-100 px-6 py-2.5 rounded-full"
          >
            <Text className="text-gray-700 font-medium">{manualLoadText}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return <View className="h-4 w-full" />;
  };

  const handleEndReached = () => {
    if (mode === 'auto' && hasMore && !loadingMore && !loading && onLoadMore) {
      onLoadMore();
    }
  };

  return (
    <FlatList
      ref={innerRef}
      data={data}
      ListEmptyComponent={renderEmptyState}
      ListFooterComponent={renderFooterState}
      onEndReached={mode === 'auto' ? handleEndReached : undefined}
      onEndReachedThreshold={0.5}
      refreshControl={
        handleRefresh ? (
          <RefreshControl 
            refreshing={Boolean(refreshing)} 
            onRefresh={handleRefresh} 
            colors={[loadingColor]} 
            tintColor={loadingColor} 
          />
        ) : undefined
      }
      {...flatListProps}
    />
  );
}
